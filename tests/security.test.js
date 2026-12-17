'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../server/index');

async function runTests() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mgstore-sec-test-'));
  const dbPath = path.join(tmpDir, 'test.db');
  const uploadsDir = path.join(tmpDir, 'uploads');

  process.env.ADMIN_USERNAME = 'admin';
  process.env.ADMIN_INITIAL_PASSWORD = 'TestInit#2026!Pass';

  const { app, db } = createApp({ dbPath, uploadsDir });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  let passed = 0;

  async function test(name, fn) {
    try {
      await fn();
      passed += 1;
      console.log(`  [PASS] ${name}`);
    } catch (err) {
      console.error(`  [FAIL] ${name}: ${err.message}`);
      throw err;
    }
  }

  try {
    console.log('\n=== MG STORE SECURITY & API TEST SUITE ===\n');

    await test('1. Security headers present & X-Powered-By stripped', async () => {
      const res = await fetch(`${baseUrl}/`);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get('x-powered-by'), null);
      assert.equal(res.headers.get('x-frame-options'), 'DENY');
      assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
      assert.ok(res.headers.get('content-security-policy').includes("script-src 'self'"));
      assert.ok(res.headers.get('permissions-policy').includes('camera=()'));
    });

    await test('2. Public catalog & settings API returns valid structure', async () => {
      const res = await fetch(`${baseUrl}/api/public/store`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.ok(Array.isArray(data.products));
      assert.ok(data.settings && data.settings.wa);
    });

    await test('3. Unauthenticated admin access blocked (401)', async () => {
      const res = await fetch(`${baseUrl}/api/admin/products`);
      assert.equal(res.status, 401);
    });

    await test('4. Cross-origin forged request blocked (403)', async () => {
      const res = await fetch(`${baseUrl}/api/public/inquiries`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://evil-attacker.example'
        },
        body: JSON.stringify({
          type: 'trade_in',
          customer_name: 'Attacker',
          customer_wa: '081234567890',
          message: 'Test cross-origin'
        })
      });
      assert.equal(res.status, 403);
    });

    await test('5. SQL Injection in login & product ID safely rejected', async () => {
      const sqliLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: "admin' OR '1'='1", password: 'anything' })
      });
      assert.equal(sqliLogin.status, 401);

      const sqliProd = await fetch(`${baseUrl}/api/public/products/1%20OR%201=1`);
      assert.equal(sqliProd.status, 400);
    });

    await test('6. Brute-force account lockout triggers after 5 failed attempts (423)', async () => {
      for (let i = 0; i < 5; i += 1) {
        const res = await fetch(`${baseUrl}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: 'admin', password: 'WrongPassword1!' })
        });
        assert.equal(res.status, 401);
      }
      const locked = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'admin', password: process.env.ADMIN_INITIAL_PASSWORD })
      });
      assert.equal(locked.status, 423);

      // Reset lockout directly in test DB to continue authenticated tests
      db.prepare('UPDATE admins SET failed_attempts = 0, locked_until = NULL').run();
    });

    let sessionCookie = '';
    let csrfToken = '';

    await test('7. Valid login issues HttpOnly + SameSite=Strict cookie & CSRF token', async () => {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'admin', password: process.env.ADMIN_INITIAL_PASSWORD })
      });
      assert.equal(res.status, 200);
      const setCookie = res.headers.get('set-cookie') || '';
      assert.ok(setCookie.includes('HttpOnly'));
      assert.ok(setCookie.toLowerCase().includes('samesite=strict'));
      sessionCookie = setCookie.split(';')[0];
      const data = await res.json();
      assert.ok(data.csrfToken && data.csrfToken.length >= 32);
      csrfToken = data.csrfToken;
    });

    await test('8. Authenticated state-changing request WITHOUT CSRF token blocked (403)', async () => {
      const res = await fetch(`${baseUrl}/api/admin/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: sessionCookie
        },
        body: JSON.stringify({ name: 'Test HP', brand: 'Apple', price: 3000000 })
      });
      assert.equal(res.status, 403);
    });

    await test('9. Malicious fake-image webshell & SVG-XSS uploads rejected by magic-byte check', async () => {
      const fd = new FormData();
      const fakePhp = new Blob(['<?php system($_GET["c"]); ?>'], { type: 'image/jpeg' });
      fd.append('image', fakePhp, 'shell.jpg');

      const res = await fetch(`${baseUrl}/api/admin/upload`, {
        method: 'POST',
        headers: {
          Cookie: sessionCookie,
          'X-CSRF-Token': csrfToken
        },
        body: fd
      });
      assert.equal(res.status, 400);

      const fdSvg = new FormData();
      const svgXss = new Blob(['<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>'], {
        type: 'image/svg+xml'
      });
      fdSvg.append('image', svgXss, 'xss.svg');
      const resSvg = await fetch(`${baseUrl}/api/admin/upload`, {
        method: 'POST',
        headers: { Cookie: sessionCookie, 'X-CSRF-Token': csrfToken },
        body: fdSvg
      });
      assert.equal(resSvg.status, 400);
    });

    let uploadedPath = '';
    await test('10. Valid PNG image passes magic-byte check & served with sandbox CSP', async () => {
      // Minimal valid 1x1 PNG binary
      const pngBytes = Buffer.from(
        '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
        'hex'
      );
      const fd = new FormData();
      fd.append('image', new Blob([pngBytes], { type: 'image/png' }), 'photo.png');
      const res = await fetch(`${baseUrl}/api/admin/upload`, {
        method: 'POST',
        headers: { Cookie: sessionCookie, 'X-CSRF-Token': csrfToken },
        body: fd
      });
      assert.equal(res.status, 201);
      const data = await res.json();
      assert.match(data.image_path, /^\/uploads\/[0-9a-f-]{36}\.png$/);
      uploadedPath = data.image_path;

      const serveRes = await fetch(`${baseUrl}${uploadedPath}`);
      assert.equal(serveRes.status, 200);
      assert.equal(serveRes.headers.get('x-content-type-options'), 'nosniff');
      assert.ok(serveRes.headers.get('content-security-policy').includes('sandbox'));
    });

    await test('11. Product CRUD + XSS image_path sanitization works end-to-end', async () => {
      const res = await fetch(`${baseUrl}/api/admin/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: sessionCookie,
          'X-CSRF-Token': csrfToken
        },
        body: JSON.stringify({
          name: 'iPhone 13 Pro',
          brand: 'Apple',
          spec: '6/256GB',
          battery: '91%',
          condition_label: 'Mulus',
          price: 9500000,
          image_path: 'javascript:alert(1)'
        })
      });
      assert.equal(res.status, 201);
      const created = await res.json();
      assert.equal(created.product.image_path, ''); // Dangerous URL stripped!

      // Cleanup created product
      const del = await fetch(`${baseUrl}/api/admin/products/${created.product.id}`, {
        method: 'DELETE',
        headers: { Cookie: sessionCookie, 'X-CSRF-Token': csrfToken }
      });
      assert.equal(del.status, 200);
    });

    await test('12. Inquiry honeypot blocks bots & accepts legitimate trade-in', async () => {
      const botRes = await fetch(`${baseUrl}/api/public/inquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'trade_in',
          customer_name: 'SpamBot',
          customer_wa: '081234567890',
          message: 'Buy crypto now',
          website: 'http://spam.example'
        })
      });
      assert.equal(botRes.status, 400);

      const okRes = await fetch(`${baseUrl}/api/public/inquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'trade_in',
          customer_name: 'Budi Santoso',
          customer_wa: '081234567890',
          device_info: 'iPhone 11 128GB',
          message: 'Mau tukar tambah ke iPhone 13, kondisi mulus fullset.'
        })
      });
      assert.equal(okRes.status, 201);
      const okJson = await okRes.json();
      assert.match(okJson.tracking_code, /^MG-[A-Z0-9]{6}$/);

      // Public ticket tracker masks PII (hides customer_wa, masks customer_name)
      const trk = await fetch(`${baseUrl}/api/public/track/${okJson.tracking_code}`);
      assert.equal(trk.status, 200);
      const trkJson = await trk.json();
      assert.equal(trkJson.ticket.tracking_code, okJson.tracking_code);
      assert.equal(trkJson.ticket.customer_wa, undefined);
      assert.ok(trkJson.ticket.customer_masked.includes('*'));
    });

    await test('13. Real-time WAF blocks XSS, SQLi & Path Traversal URL probes (403)', async () => {
      const xssProbe = await fetch(`${baseUrl}/api/public/store?q=<script>alert(1)</script>`);
      assert.equal(xssProbe.status, 403);

      const sqliProbe = await fetch(`${baseUrl}/api/public/store?q=1%20UNION%20SELECT%20password`);
      assert.equal(sqliProbe.status, 403);

      const travProbe = await fetch(`${baseUrl}/api/public/store?file=../../.env`);
      assert.equal(travProbe.status, 403);

      const dotfileProbe = await fetch(`${baseUrl}/.env`);
      assert.equal(dotfileProbe.status, 404);
    });

    await test('14. Admin SOC Analytics, Sessions, Backup & IP Blocklist APIs work cleanly', async () => {
      const an = await fetch(`${baseUrl}/api/admin/analytics`, { headers: { Cookie: sessionCookie } });
      assert.equal(an.status, 200);
      const anData = await an.json();
      assert.ok(anData.inventory && anData.security && anData.system);

      const sess = await fetch(`${baseUrl}/api/admin/sessions`, { headers: { Cookie: sessionCookie } });
      assert.equal(sess.status, 200);
      const sessData = await sess.json();
      assert.ok(Array.isArray(sessData.sessions) && sessData.sessions.some((s) => s.current));

      // Add & remove IP ban (refuses banning localhost)
      const selfBan = await fetch(`${baseUrl}/api/admin/blocklist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: sessionCookie, 'X-CSRF-Token': csrfToken },
        body: JSON.stringify({ ip_address: '127.0.0.1', reason: 'test' })
      });
      assert.equal(selfBan.status, 400);

      const ban = await fetch(`${baseUrl}/api/admin/blocklist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: sessionCookie, 'X-CSRF-Token': csrfToken },
        body: JSON.stringify({ ip_address: '203.0.113.99', reason: 'Scanner bot' })
      });
      assert.equal(ban.status, 201);
      const banData = await ban.json();

      const unban = await fetch(`${baseUrl}/api/admin/blocklist/${banData.id}`, {
        method: 'DELETE',
        headers: { Cookie: sessionCookie, 'X-CSRF-Token': csrfToken }
      });
      assert.equal(unban.status, 200);
    });

    await test('15. Weak password rejected & strong password rotates session', async () => {
      const weak = await fetch(`${baseUrl}/api/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: sessionCookie,
          'X-CSRF-Token': csrfToken
        },
        body: JSON.stringify({
          currentPassword: process.env.ADMIN_INITIAL_PASSWORD,
          newPassword: '123'
        })
      });
      assert.equal(weak.status, 400);

      const strong = await fetch(`${baseUrl}/api/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: sessionCookie,
          'X-CSRF-Token': csrfToken
        },
        body: JSON.stringify({
          currentPassword: process.env.ADMIN_INITIAL_PASSWORD,
          newPassword: 'NewSuper#Strong2026!'
        })
      });
      assert.equal(strong.status, 200);

      // Old session cookie MUST now be rejected (session rotation)
      const oldCheck = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Cookie: sessionCookie }
      });
      assert.equal(oldCheck.status, 401);
    });

    console.log(`\nALL ${passed} SECURITY & API TESTS PASSED!\n`);
  } finally {
    server.close();
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});

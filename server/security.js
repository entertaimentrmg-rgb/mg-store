'use strict';

const crypto = require('node:crypto');

const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const KEY_LEN = 64;
const ALLOWED_CONDITIONS = new Set(['Mulus', 'Normal pemakaian', 'Ada lecet']);
const ALLOWED_INQUIRY_TYPES = new Set(['order', 'trade_in', 'service', 'contact']);
const ALLOWED_INQUIRY_STATUS = new Set(['new', 'contacted', 'in_progress', 'done']);
const ALLOWED_SETTING_KEYS = new Set([
  'wa',
  'tel',
  'ig',
  'jam',
  'lokasi',
  'stat_sold',
  'stat_rating',
  'stat_checks'
]);

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, KEY_LEN, SCRYPT_PARAMS).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(password, storedHash) {
  if (typeof password !== 'string' || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hexKey] = parts;
  if (!salt || !hexKey) return false;
  const expected = Buffer.from(hexKey, 'hex');
  const actual = crypto.scryptSync(password, salt, expected.length, SCRYPT_PARAMS);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

function validatePasswordStrength(password) {
  if (typeof password !== 'string') return 'Password harus berupa teks.';
  if (password.length < 10 || password.length > 128) {
    return 'Password harus 10–128 karakter.';
  }
  if (!/[a-z]/.test(password)) return 'Password harus mengandung huruf kecil.';
  if (!/[A-Z]/.test(password)) return 'Password harus mengandung huruf besar.';
  if (!/[0-9]/.test(password)) return 'Password harus mengandung angka.';
  if (!/[^A-Za-z0-9]/.test(password)) return 'Password harus mengandung simbol (contoh: !@#$%).';
  return null;
}

function generateToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getClientIp(req) {
  return String(req.ip || req.socket?.remoteAddress || 'unknown').slice(0, 64);
}

function getUserAgent(req) {
  return String(req.get('user-agent') || 'unknown').slice(0, 200);
}

function sanitizeText(value, maxLen = 200, { allowNewlines = false } = {}) {
  if (value === undefined || value === null) return '';
  let str = String(value);
  // Remove null bytes and dangerous control characters
  str = allowNewlines
    ? str.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    : str.replace(/[\x00-\x1F\x7F]/g, ' ');
  str = str.trim();
  if (str.length > maxLen) str = str.slice(0, maxLen);
  return str;
}

function parseInteger(value, { min = 0, max = 1000000000 } = {}) {
  const num = Number(value);
  if (!Number.isFinite(num) || !Number.isInteger(num)) return null;
  if (num < min || num > max) return null;
  return num;
}

function parseBoolean(value) {
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (value === 1 || value === '1' || value === 'true') return 1;
  if (value === 0 || value === '0' || value === 'false') return 0;
  return null;
}

function validateProductInput(body, { partial = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, errors: ['Payload tidak valid.'] };
  }

  const errors = [];
  const data = {};

  if (!partial || 'name' in body) {
    const name = sanitizeText(body.name, 80);
    if (name.length < 2) errors.push('Nama HP minimal 2 karakter.');
    else data.name = name;
  }

  if (!partial || 'brand' in body) {
    const brand = sanitizeText(body.brand, 40);
    if (brand.length < 2) errors.push('Merek minimal 2 karakter.');
    else data.brand = brand;
  }

  if (!partial || 'spec' in body) {
    data.spec = sanitizeText(body.spec, 60);
  }

  if (!partial || 'battery' in body) {
    const batt = sanitizeText(body.battery, 20);
    if (batt && !/^[0-9]{1,3}%?$/.test(batt) && !/^[A-Za-z0-9\s%+/-]{1,20}$/.test(batt)) {
      errors.push('Format baterai tidak valid.');
    } else {
      data.battery = batt;
    }
  }

  if (!partial || 'condition_label' in body) {
    const cond = sanitizeText(body.condition_label || 'Mulus', 30);
    if (!ALLOWED_CONDITIONS.has(cond)) {
      errors.push('Pilihan kondisi tidak valid.');
    } else {
      data.condition_label = cond;
    }
  }

  if (!partial || 'condition_notes' in body) {
    data.condition_notes = sanitizeText(body.condition_notes, 400, { allowNewlines: true });
  }

  if (!partial || 'warranty' in body) {
    data.warranty = sanitizeText(body.warranty || 'Garansi toko 14 hari', 60);
  }

  if (!partial || 'price' in body) {
    const price = parseInteger(body.price, { min: 100000, max: 100000000 });
    if (price === null) errors.push('Harga harus angka bulat antara Rp100.000 – Rp100.000.000.');
    else data.price = price;
  }

  if ('original_price' in body && body.original_price !== '' && body.original_price !== null) {
    const orig = parseInteger(body.original_price, { min: 0, max: 100000000 });
    if (orig === null) errors.push('Harga coret tidak valid.');
    else data.original_price = orig;
  } else if (!partial) {
    data.original_price = 0;
  }

  if ('sold' in body) {
    const sold = parseBoolean(body.sold);
    if (sold === null) errors.push('Status terjual tidak valid.');
    else data.sold = sold;
  } else if (!partial) {
    data.sold = 0;
  }

  if ('featured' in body) {
    const featured = parseBoolean(body.featured);
    if (featured === null) errors.push('Status unggulan tidak valid.');
    else data.featured = featured;
  } else if (!partial) {
    data.featured = 0;
  }

  return errors.length ? { ok: false, errors } : { ok: true, data };
}

function validateInquiryInput(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, errors: ['Payload tidak valid.'] };
  }

  // Honeypot anti-bot field
  if (body.website && String(body.website).trim() !== '') {
    return { ok: false, spam: true, errors: ['Permintaan ditolak.'] };
  }

  const errors = [];
  const type = sanitizeText(body.type || 'trade_in', 20);
  if (!ALLOWED_INQUIRY_TYPES.has(type)) {
    errors.push('Jenis permintaan tidak valid.');
  }

  const customer_name = sanitizeText(body.customer_name, 80);
  if (customer_name.length < 2) {
    errors.push('Nama minimal 2 karakter.');
  }

  const customer_wa = sanitizeText(body.customer_wa, 25).replace(/[\s-]/g, '');
  if (!/^(?:\+?62|0)[0-9]{8,14}$/.test(customer_wa)) {
    errors.push('Nomor WhatsApp tidak valid (gunakan format 08... atau 628...).');
  }

  let product_id = null;
  if (body.product_id !== undefined && body.product_id !== null && body.product_id !== '') {
    const pid = parseInteger(body.product_id, { min: 1, max: 100000000 });
    if (pid === null) errors.push('ID produk tidak valid.');
    else product_id = pid;
  }

  const device_info = sanitizeText(body.device_info, 160);
  const message = sanitizeText(body.message, 600, { allowNewlines: true });
  if (message.length < 5) {
    errors.push('Pesan/detail minimal 5 karakter.');
  }

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    data: { type, customer_name, customer_wa, product_id, device_info, message }
  };
}

function validateSettingsInput(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, errors: ['Payload tidak valid.'] };
  }
  const errors = [];
  const data = {};

  for (const [key, rawVal] of Object.entries(body)) {
    if (!ALLOWED_SETTING_KEYS.has(key)) continue;
    const val = sanitizeText(rawVal, 120);
    if (key === 'wa' && !/^62[0-9]{8,15}$/.test(val)) {
      errors.push('Nomor WA harus format angka diawali 62 (contoh: 62882003805792).');
    } else if (key === 'ig' && !/^[A-Za-z0-9._]{1,30}$/.test(val)) {
      errors.push('Username Instagram hanya boleh huruf, angka, titik, atau underscore.');
    } else if (val.length < 1) {
      errors.push(`Field ${key} tidak boleh kosong.`);
    } else {
      data[key] = val;
    }
  }

  if (!Object.keys(data).length && !errors.length) {
    errors.push('Tidak ada pengaturan valid yang dikirim.');
  }
  return errors.length ? { ok: false, errors } : { ok: true, data };
}

/**
 * Inspects actual binary magic bytes to prevent fake-extension / webshell / SVG-XSS uploads.
 */
function verifyImageMagicBytes(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: '.jpg', mime: 'image/jpeg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: '.png', mime: 'image/png' };
  }
  // WebP: "RIFF" .... "WEBP"
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: '.webp', mime: 'image/webp' };
  }
  return null;
}

function logAudit(db, { actor = 'anonymous', action, target = '', req = null, status = 'ok', details = '' }) {
  try {
    const stmt = db.prepare(`
      INSERT INTO audit_logs (actor, action, target, ip_address, user_agent, status, details)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      sanitizeText(actor, 60),
      sanitizeText(action, 60),
      sanitizeText(target, 120),
      req ? getClientIp(req) : 'system',
      req ? getUserAgent(req) : 'system',
      sanitizeText(status, 20),
      sanitizeText(details, 300)
    );
  } catch (err) {
    console.error('[AUDIT_LOG_ERROR]', err.message);
  }
}

function createOriginCheckMiddleware(allowedOriginsList) {
  const allowed = new Set(allowedOriginsList.filter(Boolean));
  return function requireOriginCheck(req, res, next) {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();

    const origin = req.get('origin');
    const referer = req.get('referer');
    const host = req.get('host');
    const expectedSameOriginHttp = `http://${host}`;
    const expectedSameOriginHttps = `https://${host}`;

    const isAllowedOrigin = (val) => {
      if (!val) return false;
      try {
        const parsed = new URL(val).origin;
        return (
          parsed === expectedSameOriginHttp ||
          parsed === expectedSameOriginHttps ||
          allowed.has(parsed)
        );
      } catch {
        return false;
      }
    };

    if (origin) {
      if (isAllowedOrigin(origin)) return next();
      return res.status(403).json({ error: 'Origin tidak diizinkan.' });
    }
    if (referer) {
      if (isAllowedOrigin(referer)) return next();
      return res.status(403).json({ error: 'Referer tidak diizinkan.' });
    }
    // Block cross-site requests with Sec-Fetch-Site: cross-site
    const fetchSite = req.get('sec-fetch-site');
    if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
      return res.status(403).json({ error: 'Permintaan lintas-situs ditolak.' });
    }
    return next();
  };
}

function createAuthMiddleware(db) {
  return function requireAuth(req, res, next) {
    const rawSid = req.cookies?.mg_sid;
    if (!rawSid || typeof rawSid !== 'string' || rawSid.length < 32) {
      return res.status(401).json({ error: 'Sesi tidak valid. Silakan login kembali.' });
    }

    const tokenHash = sha256(rawSid);
    const session = db
      .prepare(
        `SELECT s.token_hash, s.admin_id, s.csrf_token, s.expires_at, a.username, a.role
         FROM sessions s
         JOIN admins a ON a.id = s.admin_id
         WHERE s.token_hash = ?`
      )
      .get(tokenHash);

    if (!session || new Date(session.expires_at).getTime() <= Date.now()) {
      if (session) {
        db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
      }
      res.clearCookie('mg_sid', { path: '/' });
      return res.status(401).json({ error: 'Sesi telah berakhir. Silakan login kembali.' });
    }

    req.admin = { id: session.admin_id, username: session.username, role: session.role };
    req.session = session;
    return next();
  };
}

function requireCsrf(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const headerToken = req.get('x-csrf-token');
  if (!req.session || !headerToken || !safeEqual(headerToken, req.session.csrf_token)) {
    return res.status(403).json({ error: 'Token keamanan (CSRF) tidak valid. Muat ulang halaman.' });
  }
  return next();
}

const WAF_PATTERNS = [
  { name: 'path_traversal', regex: /(\.\.[\/\\]|%2e%2e|%252e%252e)/i },
  { name: 'xss_probe', regex: /(<script\b|javascript:|onerror\s*=|onload\s*=)/i },
  { name: 'sqli_probe', regex: /(\bunion\b[\s+]+select\b|\bdrop\b[\s+]+table\b|'\s*or\s*'1'\s*=\s*'1|--\s*$)/i }
];

function createWafMiddleware(db) {
  return function wafGuard(req, res, next) {
    const ip = getClientIp(req);
    const banned = db.prepare('SELECT id, reason FROM ip_blocklist WHERE ip_address = ?').get(ip);
    if (banned) {
      logAudit(db, {
        actor: 'waf',
        action: 'ip_blocked',
        target: req.originalUrl.slice(0, 100),
        req,
        status: 'blocked',
        details: banned.reason
      });
      return res.status(403).json({ error: 'Akses ditolak oleh sistem keamanan.' });
    }

    let decodedUrl = '';
    try {
      decodedUrl = decodeURIComponent(req.originalUrl || '');
    } catch {
      decodedUrl = String(req.originalUrl || '');
    }

    for (const rule of WAF_PATTERNS) {
      if (rule.regex.test(decodedUrl)) {
        logAudit(db, {
          actor: 'waf',
          action: `waf_${rule.name}`,
          target: req.originalUrl.slice(0, 100),
          req,
          status: 'blocked',
          details: `Matched rule ${rule.name}`
        });
        return res.status(403).json({ error: 'Permintaan mencurigakan diblokir oleh WAF.' });
      }
    }

    return next();
  };
}

const IMG_PATH_RE = /^\/(uploads\/[0-9a-f-]{36}|assets\/catalog\/[a-z0-9-]+)\.(jpg|png|webp)$/i;

function sanitizeImageList(list) {
  if (!Array.isArray(list)) return [];
  const clean = list.map((v) => (typeof v === 'string' ? v.trim() : '')).filter((v) => IMG_PATH_RE.test(v));
  return [...new Set(clean)].slice(0, 10);
}

function parseImageList(raw, fallback) {
  let arr = [];
  try {
    arr = JSON.parse(raw || '[]');
  } catch {
    arr = [];
  }
  arr = sanitizeImageList(arr);
  if (!arr.length && typeof fallback === 'string' && IMG_PATH_RE.test(fallback)) arr = [fallback];
  return arr;
}

function isValidIpAddress(ip) {
  if (typeof ip !== 'string') return false;
  const trimmed = ip.trim();
  // IPv4 or IPv6 basic strict validation
  const ipv4 = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
  const ipv6 = /^[0-9a-fA-F:]{2,45}$/;
  return ipv4.test(trimmed) || (trimmed.includes(':') && ipv6.test(trimmed));
}

module.exports = {
  ALLOWED_INQUIRY_STATUS,
  hashPassword,
  verifyPassword,
  validatePasswordStrength,
  generateToken,
  sha256,
  safeEqual,
  getClientIp,
  getUserAgent,
  sanitizeText,
  parseInteger,
  validateProductInput,
  validateInquiryInput,
  validateSettingsInput,
  verifyImageMagicBytes,
  logAudit,
  createOriginCheckMiddleware,
  createAuthMiddleware,
  requireCsrf,
  createWafMiddleware,
  isValidIpAddress,
  sanitizeImageList,
  parseImageList
};

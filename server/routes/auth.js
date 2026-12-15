'use strict';

const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  verifyPassword,
  hashPassword,
  validatePasswordStrength,
  generateToken,
  sha256,
  getClientIp,
  getUserAgent,
  sanitizeText,
  logAudit,
  requireCsrf
} = require('../security');

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_MS
  };
}

function createAuthRouter(db, requireAuth) {
  const router = express.Router();

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Terlalu banyak percobaan login. Coba lagi dalam 15 menit.' }
  });

  // Login
  router.post('/login', loginLimiter, (req, res) => {
    const username = sanitizeText(req.body?.username, 60);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!username || !password || password.length > 128) {
      return res.status(400).json({ error: 'Username dan password wajib diisi.' });
    }

    const admin = db
      .prepare(
        `SELECT id, username, password_hash, role, failed_attempts, locked_until, must_change_password
         FROM admins WHERE username = ?`
      )
      .get(username);

    // Prevent timing/enumeration attacks with uniform failure message
    if (!admin) {
      logAudit(db, {
        actor: username,
        action: 'login_failed',
        req,
        status: 'denied',
        details: 'Unknown username'
      });
      return res.status(401).json({ error: 'Username atau password salah.' });
    }

    // Check account lockout
    if (admin.locked_until && new Date(admin.locked_until).getTime() > Date.now()) {
      const minsLeft = Math.ceil((new Date(admin.locked_until).getTime() - Date.now()) / 60000);
      logAudit(db, {
        actor: admin.username,
        action: 'login_blocked_locked',
        req,
        status: 'blocked',
        details: `Account locked (${minsLeft}m left)`
      });
      return res.status(423).json({
        error: `Akun terkunci sementara karena terlalu banyak percobaan gagal. Coba lagi dalam ${minsLeft} menit.`
      });
    }

    const valid = verifyPassword(password, admin.password_hash);
    if (!valid) {
      const nextFails = admin.failed_attempts + 1;
      const lockedUntil =
        nextFails >= MAX_FAILED_ATTEMPTS ? new Date(Date.now() + LOCKOUT_MS).toISOString() : null;

      db.prepare(
        `UPDATE admins SET failed_attempts = ?, locked_until = ?, updated_at = datetime('now') WHERE id = ?`
      ).run(nextFails, lockedUntil, admin.id);

      logAudit(db, {
        actor: admin.username,
        action: lockedUntil ? 'account_locked' : 'login_failed',
        req,
        status: 'denied',
        details: `attempt=${nextFails}`
      });

      return res.status(401).json({ error: 'Username atau password salah.' });
    }

    // Success: reset failed attempts & create new rotated session
    db.prepare(
      `UPDATE admins SET failed_attempts = 0, locked_until = NULL, updated_at = datetime('now') WHERE id = ?`
    ).run(admin.id);

    // Clean expired sessions for this admin
    db.prepare(`DELETE FROM sessions WHERE admin_id = ? AND datetime(expires_at) <= datetime('now')`).run(
      admin.id
    );

    const rawSid = generateToken(32);
    const tokenHash = sha256(rawSid);
    const csrfToken = generateToken(24);
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();

    db.prepare(
      `INSERT INTO sessions (token_hash, admin_id, csrf_token, ip_address, user_agent, expires_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(tokenHash, admin.id, csrfToken, getClientIp(req), getUserAgent(req), expiresAt);

    logAudit(db, {
      actor: admin.username,
      action: 'login_success',
      req,
      status: 'ok'
    });

    res.cookie('mg_sid', rawSid, cookieOptions());
    res.set('Cache-Control', 'no-store');
    return res.json({
      ok: true,
      admin: {
        id: admin.id,
        username: admin.username,
        role: admin.role,
        mustChangePassword: Boolean(admin.must_change_password)
      },
      csrfToken
    });
  });

  // Current authenticated session info
  router.get('/me', requireAuth, (req, res) => {
    const adminRow = db
      .prepare('SELECT id, username, role, must_change_password FROM admins WHERE id = ?')
      .get(req.admin.id);

    res.set('Cache-Control', 'no-store');
    return res.json({
      authenticated: true,
      admin: {
        id: adminRow.id,
        username: adminRow.username,
        role: adminRow.role,
        mustChangePassword: Boolean(adminRow.must_change_password)
      },
      csrfToken: req.session.csrf_token
    });
  });

  // Logout current session
  router.post('/logout', requireAuth, requireCsrf, (req, res) => {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(req.session.token_hash);
    res.clearCookie('mg_sid', { path: '/' });
    logAudit(db, {
      actor: req.admin.username,
      action: 'logout',
      req,
      status: 'ok'
    });
    return res.json({ ok: true });
  });

  // Logout all sessions across all devices
  router.post('/logout-all', requireAuth, requireCsrf, (req, res) => {
    db.prepare('DELETE FROM sessions WHERE admin_id = ?').run(req.admin.id);
    res.clearCookie('mg_sid', { path: '/' });
    logAudit(db, {
      actor: req.admin.username,
      action: 'logout_all_devices',
      req,
      status: 'ok'
    });
    return res.json({ ok: true });
  });

  // Change password (invalidates all other sessions + rotates current session)
  router.post('/change-password', requireAuth, requireCsrf, (req, res) => {
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Password lama dan password baru wajib diisi.' });
    }

    const strengthError = validatePasswordStrength(newPassword);
    if (strengthError) {
      return res.status(400).json({ error: strengthError });
    }

    const admin = db.prepare('SELECT id, username, password_hash FROM admins WHERE id = ?').get(req.admin.id);
    if (!verifyPassword(currentPassword, admin.password_hash)) {
      logAudit(db, {
        actor: admin.username,
        action: 'change_password_failed',
        req,
        status: 'denied',
        details: 'Wrong current password'
      });
      return res.status(401).json({ error: 'Password saat ini salah.' });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({ error: 'Password baru tidak boleh sama dengan password lama.' });
    }

    const newHash = hashPassword(newPassword);
    db.prepare(
      `UPDATE admins SET password_hash = ?, must_change_password = 0, updated_at = datetime('now') WHERE id = ?`
    ).run(newHash, admin.id);

    // Revoke all old sessions and issue a fresh rotated session
    db.prepare('DELETE FROM sessions WHERE admin_id = ?').run(admin.id);

    const rawSid = generateToken(32);
    const tokenHash = sha256(rawSid);
    const csrfToken = generateToken(24);
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();

    db.prepare(
      `INSERT INTO sessions (token_hash, admin_id, csrf_token, ip_address, user_agent, expires_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(tokenHash, admin.id, csrfToken, getClientIp(req), getUserAgent(req), expiresAt);

    logAudit(db, {
      actor: admin.username,
      action: 'password_changed',
      req,
      status: 'ok'
    });

    res.cookie('mg_sid', rawSid, cookieOptions());
    return res.json({
      ok: true,
      csrfToken,
      message: 'Password berhasil diubah dan seluruh sesi perangkat lain telah dikeluarkan.'
    });
  });

  return router;
}

module.exports = { createAuthRouter };

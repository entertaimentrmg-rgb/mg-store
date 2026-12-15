'use strict';

require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const { initDatabase } = require('./db');
const { createOriginCheckMiddleware, createAuthMiddleware, createWafMiddleware } = require('./security');
const { createPublicRouter } = require('./routes/public');
const { createAuthRouter } = require('./routes/auth');
const { createAdminRouter } = require('./routes/admin');

function createApp({ dbPath, uploadsDir } = {}) {
  const ROOT_DIR = path.resolve(__dirname, '..');
  const DB_PATH = dbPath || path.join(ROOT_DIR, 'data', 'mgstore.db');
  const UPLOADS_DIR = uploadsDir || path.join(ROOT_DIR, 'uploads');
  const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

  const db = initDatabase(DB_PATH);
  const app = express();

  // Disable server fingerprint header
  app.disable('x-powered-by');

  if (process.env.TRUST_PROXY === '1') {
    app.set('trust proxy', 1);
  }

  // 1. Strict HTTP Security Headers (CSP, X-Frame-Options, nosniff, HSTS, etc.)
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          imgSrc: ["'self'", 'data:', 'blob:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'none'"],
          upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null
        }
      },
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: { policy: 'same-origin' },
      crossOriginResourcePolicy: { policy: 'same-origin' },
      frameguard: { action: 'deny' },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      hsts:
        process.env.NODE_ENV === 'production'
          ? { maxAge: 31536000, includeSubDomains: true, preload: true }
          : false
    })
  );

  // Permissions-Policy header (disable unnecessary browser sensors/APIs)
  app.use((req, res, next) => {
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()'
    );
    next();
  });

  // 2. Real-time WAF & IP Blocklist Guard
  app.use(createWafMiddleware(db));

  // 3. Global API Rate Limiter
  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Terlalu banyak permintaan. Coba lagi sebentar lagi.' }
  });

  // 3. Body & Cookie Parsers with strict size limits
  app.use(express.json({ limit: '100kb', strict: true }));
  app.use(express.urlencoded({ extended: false, limit: '50kb', parameterLimit: 30 }));
  app.use(cookieParser());

  // 4. Origin / Referer verification for mutating requests
  const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  app.use('/api', apiLimiter, createOriginCheckMiddleware(allowedOrigins));

  // 5. Auth middleware & API routes
  const requireAuth = createAuthMiddleware(db);
  app.use('/api/public', createPublicRouter(db));
  app.use('/api/auth', createAuthRouter(db, requireAuth));
  app.use('/api/admin', createAdminRouter(db, requireAuth, UPLOADS_DIR));

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'mg-store' });
  });

  // 6. Hardened static serving for uploaded images (strict UUID regex + nosniff)
  app.get('/uploads/:filename', (req, res) => {
    const filename = String(req.params.filename || '');
    if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(filename)) {
      return res.status(404).end();
    }
    const fullPath = path.resolve(UPLOADS_DIR, filename);
    const resolvedRoot = path.resolve(UPLOADS_DIR);
    if (!fullPath.startsWith(resolvedRoot + path.sep) || !fs.existsSync(fullPath)) {
      return res.status(404).end();
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    res.setHeader('Cache-Control', 'public, max-age=86400, immutable');
    return res.sendFile(fullPath);
  });

  // 7. Static frontend assets (dotfiles denied)
  app.use(
    express.static(PUBLIC_DIR, {
      dotfiles: 'deny',
      etag: true,
      index: 'index.html',
      maxAge: process.env.NODE_ENV === 'production' ? '1h' : 0
    })
  );

  // Clean /admin shortcut -> admin.html
  app.get('/admin', (req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, 'admin.html'));
  });

  // 8. 404 handler for unknown API routes
  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
  });

  // 9. Safe global error handler (never leaks stack traces or internals)
  app.use((err, req, res, next) => {
    if (err && err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Format JSON tidak valid.' });
    }
    if (err && err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Ukuran data terlalu besar.' });
    }
    console.error('[SERVER_ERROR]', err?.message || err);
    if (res.headersSent) return next(err);
    return res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  });

  return { app, db };
}

if (require.main === module) {
  const PORT = Number(process.env.PORT) || 3000;
  const { app } = createApp();
  app.listen(PORT, () => {
    console.log(`MG STORE server aktif di http://localhost:${PORT}`);
    console.log(`Panel Admin tersedia di http://localhost:${PORT}/admin`);
  });
}

module.exports = { createApp };

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');
const multer = require('multer');
const { getAllSettings } = require('../db');
const {
  ALLOWED_INQUIRY_STATUS,
  getClientIp,
  sanitizeText,
  parseInteger,
  validateProductInput,
  validateSettingsInput,
  verifyImageMagicBytes,
  logAudit,
  requireCsrf,
  isValidIpAddress,
  sanitizeImageList,
  parseImageList
} = require('../security');

const MAX_UPLOAD_BYTES = 3 * 1024 * 1024; // 3 MB

function createAdminRouter(db, requireAuth, uploadsDir) {
  const router = express.Router();

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: MAX_UPLOAD_BYTES,
      files: 1
    }
  });

  // Protect ALL admin endpoints with Auth + CSRF
  router.use(requireAuth, requireCsrf);

  // Dashboard summary
  router.get('/dashboard', (req, res) => {
    const stats = db
      .prepare(
        `SELECT
           (SELECT COUNT(*) FROM products) AS total_products,
           (SELECT COUNT(*) FROM products WHERE sold = 0) AS ready_products,
           (SELECT COUNT(*) FROM products WHERE sold = 1) AS sold_products,
           (SELECT COUNT(*) FROM inquiries WHERE status = 'new') AS new_inquiries,
           (SELECT COUNT(*) FROM inquiries) AS total_inquiries,
           (SELECT COUNT(*) FROM sessions WHERE datetime(expires_at) > datetime('now')) AS active_sessions`
      )
      .get();

    res.set('Cache-Control', 'no-store');
    res.json({ stats });
  });

  // Secure image upload (Magic-Byte verified, UUID filename)
  router.post('/upload', (req, res) => {
    upload.single('image')(req, res, (err) => {
      if (err) {
        const msg =
          err.code === 'LIMIT_FILE_SIZE'
            ? 'Ukuran foto maksimal 3MB.'
            : 'Gagal memproses upload file.';
        return res.status(400).json({ error: msg });
      }
      if (!req.file || !req.file.buffer) {
        return res.status(400).json({ error: 'Tidak ada file foto yang dikirim.' });
      }

      const detected = verifyImageMagicBytes(req.file.buffer);
      if (!detected) {
        logAudit(db, {
          actor: req.admin.username,
          action: 'upload_rejected_invalid_magic',
          req,
          status: 'blocked',
          details: `original=${req.file.originalname}`
        });
        return res.status(400).json({
          error: 'File ditolak! Hanya gambar asli JPEG, PNG, atau WebP yang diperbolehkan.'
        });
      }

      fs.mkdirSync(uploadsDir, { recursive: true });
      const filename = `${crypto.randomUUID()}${detected.ext}`;
      const destPath = path.join(uploadsDir, filename);

      // Defense-in-depth path traversal check
      const resolvedDest = path.resolve(destPath);
      const resolvedUploads = path.resolve(uploadsDir);
      if (!resolvedDest.startsWith(resolvedUploads + path.sep)) {
        return res.status(400).json({ error: 'Path file tidak valid.' });
      }

      fs.writeFileSync(resolvedDest, req.file.buffer, { flag: 'wx' });

      const publicPath = `/uploads/${filename}`;
      logAudit(db, {
        actor: req.admin.username,
        action: 'image_uploaded',
        target: publicPath,
        req,
        status: 'ok'
      });

      return res.status(201).json({ ok: true, image_path: publicPath });
    });
  });

  // List all products
  router.get('/products', (req, res) => {
    const products = db
      .prepare(
        `SELECT id, name, brand, spec, battery, condition_label, condition_notes,
                warranty, price, original_price, sold, featured, image_path, images, created_at, updated_at
         FROM products ORDER BY id DESC`
      )
      .all()
      .map((p) => ({
        ...p,
        sold: Boolean(p.sold),
        featured: Boolean(p.featured),
        images: parseImageList(p.images, p.image_path)
      }));

    res.set('Cache-Control', 'no-store');
    res.json({ products });
  });

  // Create product
  router.post('/products', (req, res) => {
    const validated = validateProductInput(req.body, { partial: false });
    if (!validated.ok) {
      return res.status(400).json({ error: validated.errors[0], errors: validated.errors });
    }

    const d = validated.data;
    const imagePath = sanitizeUploadedImagePath(req.body?.image_path);

    const info = db
      .prepare(
        `INSERT INTO products
         (name, brand, spec, battery, condition_label, condition_notes, warranty, price, original_price, sold, featured, image_path)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        d.name,
        d.brand,
        d.spec,
        d.battery,
        d.condition_label,
        d.condition_notes,
        d.warranty,
        d.price,
        d.original_price,
        d.sold,
        d.featured,
        imagePath
      );

    logAudit(db, {
      actor: req.admin.username,
      action: 'product_created',
      target: `product:${info.lastInsertRowid}`,
      req,
      status: 'ok',
      details: `${d.brand} ${d.name} (${d.price})`
    });

    const imgs = sanitizeImageList(req.body?.images);
    if (imgs.length) {
      db.prepare('UPDATE products SET images = ?, image_path = ? WHERE id = ?').run(
        JSON.stringify(imgs),
        imgs[0],
        info.lastInsertRowid
      );
    }
    const created = db.prepare('SELECT * FROM products WHERE id = ?').get(info.lastInsertRowid);
    return res.status(201).json({
      ok: true,
      product: { ...created, sold: Boolean(created.sold), featured: Boolean(created.featured) }
    });
  });

  // Update product
  router.put('/products/:id', (req, res) => {
    const id = parseInteger(req.params.id, { min: 1, max: 100000000 });
    if (id === null) return res.status(400).json({ error: 'ID produk tidak valid.' });

    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Produk tidak ditemukan.' });

    const validated = validateProductInput(req.body, { partial: true });
    if (!validated.ok) {
      return res.status(400).json({ error: validated.errors[0], errors: validated.errors });
    }

    const d = validated.data;
    const nextImagePath =
      'image_path' in req.body
        ? sanitizeUploadedImagePath(req.body.image_path)
        : existing.image_path;

    db.prepare(
      `UPDATE products SET
        name = ?, brand = ?, spec = ?, battery = ?, condition_label = ?,
        condition_notes = ?, warranty = ?, price = ?, original_price = ?,
        sold = ?, featured = ?, image_path = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      d.name ?? existing.name,
      d.brand ?? existing.brand,
      d.spec ?? existing.spec,
      d.battery ?? existing.battery,
      d.condition_label ?? existing.condition_label,
      d.condition_notes ?? existing.condition_notes,
      d.warranty ?? existing.warranty,
      d.price ?? existing.price,
      d.original_price ?? existing.original_price,
      d.sold ?? existing.sold,
      d.featured ?? existing.featured,
      nextImagePath,
      id
    );

    // Clean up old uploaded image if replaced
    if (existing.image_path && existing.image_path !== nextImagePath) {
      safeDeleteUpload(uploadsDir, existing.image_path);
    }

    logAudit(db, {
      actor: req.admin.username,
      action: 'product_updated',
      target: `product:${id}`,
      req,
      status: 'ok'
    });

    if (Array.isArray(req.body?.images)) {
      const imgs = sanitizeImageList(req.body.images);
      db.prepare('UPDATE products SET images = ?, image_path = ? WHERE id = ?').run(
        JSON.stringify(imgs),
        imgs[0] || '',
        id
      );
    }
    const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    return res.json({
      ok: true,
      product: { ...updated, sold: Boolean(updated.sold), featured: Boolean(updated.featured) }
    });
  });

  // Delete product
  router.delete('/products/:id', (req, res) => {
    const id = parseInteger(req.params.id, { min: 1, max: 100000000 });
    if (id === null) return res.status(400).json({ error: 'ID produk tidak valid.' });

    const existing = db.prepare('SELECT id, name, image_path FROM products WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Produk tidak ditemukan.' });

    db.prepare('DELETE FROM products WHERE id = ?').run(id);
    if (existing.image_path) {
      safeDeleteUpload(uploadsDir, existing.image_path);
    }

    logAudit(db, {
      actor: req.admin.username,
      action: 'product_deleted',
      target: `product:${id}`,
      req,
      status: 'ok',
      details: existing.name
    });

    return res.json({ ok: true });
  });

  // List inquiries / trade-in inbox
  router.get('/inquiries', (req, res) => {
    const inquiries = db
      .prepare(
        `SELECT i.id, i.tracking_code, i.type, i.customer_name, i.customer_wa, i.product_id,
                p.name AS product_name, i.device_info, i.message, i.status, i.admin_notes, i.created_at
         FROM inquiries i
         LEFT JOIN products p ON p.id = i.product_id
         ORDER BY i.id DESC
         LIMIT 200`
      )
      .all();

    res.set('Cache-Control', 'no-store');
    res.json({ inquiries });
  });

  // Update inquiry status
  router.patch('/inquiries/:id', (req, res) => {
    const id = parseInteger(req.params.id, { min: 1, max: 100000000 });
    if (id === null) return res.status(400).json({ error: 'ID tidak valid.' });

    const status = String(req.body?.status || '').trim();
    if (!ALLOWED_INQUIRY_STATUS.has(status)) {
      return res.status(400).json({ error: 'Status tidak valid.' });
    }
    const hasNotes = typeof req.body?.admin_notes === 'string';
    const notes = hasNotes ? sanitizeText(req.body.admin_notes, 240) : null;

    const resInfo = hasNotes
      ? db.prepare('UPDATE inquiries SET status = ?, admin_notes = ? WHERE id = ?').run(status, notes, id)
      : db.prepare('UPDATE inquiries SET status = ? WHERE id = ?').run(status, id);
    if (resInfo.changes === 0) return res.status(404).json({ error: 'Data tidak ditemukan.' });

    logAudit(db, {
      actor: req.admin.username,
      action: 'inquiry_status_updated',
      target: `inquiry:${id}`,
      req,
      status: 'ok',
      details: `status=${status}`
    });

    return res.json({ ok: true });
  });

  // Delete inquiry
  router.delete('/inquiries/:id', (req, res) => {
    const id = parseInteger(req.params.id, { min: 1, max: 100000000 });
    if (id === null) return res.status(400).json({ error: 'ID tidak valid.' });

    const resInfo = db.prepare('DELETE FROM inquiries WHERE id = ?').run(id);
    if (resInfo.changes === 0) return res.status(404).json({ error: 'Data tidak ditemukan.' });

    logAudit(db, {
      actor: req.admin.username,
      action: 'inquiry_deleted',
      target: `inquiry:${id}`,
      req,
      status: 'ok'
    });

    return res.json({ ok: true });
  });

  // Get & update store settings
  router.get('/settings', (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({ settings: getAllSettings(db) });
  });

  router.put('/settings', (req, res) => {
    const validated = validateSettingsInput(req.body);
    if (!validated.ok) {
      return res.status(400).json({ error: validated.errors[0], errors: validated.errors });
    }

    const upsert = db.prepare(
      `INSERT INTO store_settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    );
    for (const [k, v] of Object.entries(validated.data)) {
      upsert.run(k, v);
    }

    logAudit(db, {
      actor: req.admin.username,
      action: 'settings_updated',
      req,
      status: 'ok',
      details: Object.keys(validated.data).join(',')
    });

    return res.json({ ok: true, settings: getAllSettings(db) });
  });

  // Audit logs viewer
  router.get('/audit-logs', (req, res) => {
    const logs = db
      .prepare(
        `SELECT id, actor, action, target, ip_address, status, details, created_at
         FROM audit_logs ORDER BY id DESC LIMIT 150`
      )
      .all();

    res.set('Cache-Control', 'no-store');
    res.json({ logs });
  });

  // Rich Analytics & System Telemetry for Command Center
  router.get('/analytics', (req, res) => {
    const inventory = db
      .prepare(
        `SELECT
           COUNT(*) AS total_units,
           SUM(CASE WHEN sold = 0 THEN 1 ELSE 0 END) AS ready_units,
           SUM(CASE WHEN sold = 1 THEN 1 ELSE 0 END) AS sold_units,
           COALESCE(SUM(CASE WHEN sold = 0 THEN price ELSE 0 END), 0) AS ready_value,
           COALESCE(SUM(CASE WHEN sold = 1 THEN price ELSE 0 END), 0) AS sold_value,
           COALESCE(AVG(price), 0) AS avg_price
         FROM products`
      )
      .get();

    const byBrand = db
      .prepare(
        `SELECT brand,
                COUNT(*) AS total,
                SUM(CASE WHEN sold = 0 THEN 1 ELSE 0 END) AS ready,
                COALESCE(SUM(CASE WHEN sold = 0 THEN price ELSE 0 END), 0) AS ready_value
         FROM products
         GROUP BY brand
         ORDER BY total DESC`
      )
      .all();

    const securitySummary = db
      .prepare(
        `SELECT
           SUM(CASE WHEN status = 'ok' THEN 1 ELSE 0 END) AS ok_events,
           SUM(CASE WHEN status = 'denied' THEN 1 ELSE 0 END) AS denied_events,
           SUM(CASE WHEN status = 'blocked' THEN 1 ELSE 0 END) AS blocked_events,
           COUNT(*) AS total_events
         FROM audit_logs`
      )
      .get();

    const inquirySummary = db
      .prepare(
        `SELECT
           COUNT(*) AS total,
           SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS unread,
           SUM(CASE WHEN type = 'trade_in' THEN 1 ELSE 0 END) AS trade_ins,
           SUM(CASE WHEN type = 'service' THEN 1 ELSE 0 END) AS services
         FROM inquiries`
      )
      .get();

    const blockedIpsCount = db.prepare('SELECT COUNT(*) AS cnt FROM ip_blocklist').get().cnt;
    const activeSessionsCount = db
      .prepare(`SELECT COUNT(*) AS cnt FROM sessions WHERE datetime(expires_at) > datetime('now')`)
      .get().cnt;

    res.set('Cache-Control', 'no-store');
    res.json({
      inventory,
      byBrand,
      security: {
        ...securitySummary,
        blocked_ips: blockedIpsCount,
        active_sessions: activeSessionsCount
      },
      inquiries: inquirySummary,
      system: {
        uptimeSeconds: Math.floor(process.uptime()),
        memoryMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
        nodeVersion: process.version,
        env: process.env.NODE_ENV || 'development'
      }
    });
  });

  // Active Sessions Manager
  router.get('/sessions', (req, res) => {
    const rows = db
      .prepare(
        `SELECT token_hash, ip_address, user_agent, expires_at, created_at
         FROM sessions
         WHERE admin_id = ? AND datetime(expires_at) > datetime('now')
         ORDER BY created_at DESC`
      )
      .all(req.admin.id);

    const sessions = rows.map((s) => ({
      id: s.token_hash.slice(0, 16),
      ip_address: s.ip_address,
      user_agent: s.user_agent,
      created_at: s.created_at,
      expires_at: s.expires_at,
      current: s.token_hash === req.session.token_hash
    }));

    res.set('Cache-Control', 'no-store');
    res.json({ sessions });
  });

  router.delete('/sessions/:prefix', (req, res) => {
    const prefix = String(req.params.prefix || '');
    if (!/^[0-9a-f]{16}$/i.test(prefix)) {
      return res.status(400).json({ error: 'ID sesi tidak valid.' });
    }
    const target = db
      .prepare('SELECT token_hash FROM sessions WHERE admin_id = ? AND substr(token_hash, 1, 16) = ?')
      .get(req.admin.id, prefix);
    if (!target) return res.status(404).json({ error: 'Sesi tidak ditemukan.' });
    if (target.token_hash === req.session.token_hash) {
      return res.status(400).json({ error: 'Gunakan tombol Keluar untuk menutup sesi saat ini.' });
    }
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(target.token_hash);
    logAudit(db, {
      actor: req.admin.username,
      action: 'session_revoked',
      target: prefix,
      req,
      status: 'ok'
    });
    return res.json({ ok: true });
  });

  // Live WAF IP Blocklist Manager
  router.get('/blocklist', (req, res) => {
    const items = db
      .prepare('SELECT id, ip_address, reason, blocked_by, created_at FROM ip_blocklist ORDER BY id DESC')
      .all();
    res.set('Cache-Control', 'no-store');
    res.json({ items });
  });

  router.post('/blocklist', (req, res) => {
    const ip = sanitizeText(req.body?.ip_address, 64);
    const reason = sanitizeText(req.body?.reason || 'Diblokir manual oleh admin', 160);
    if (!isValidIpAddress(ip)) {
      return res.status(400).json({ error: 'Format alamat IP tidak valid (IPv4/IPv6).' });
    }
    const currentIp = getClientIp(req);
    if (ip === currentIp || ip === '127.0.0.1' || ip === '::1') {
      return res.status(400).json({ error: 'Tidak dapat memblokir IP kamu sendiri atau localhost.' });
    }
    try {
      const info = db
        .prepare('INSERT INTO ip_blocklist (ip_address, reason, blocked_by) VALUES (?, ?, ?)')
        .run(ip, reason, req.admin.username);
      logAudit(db, {
        actor: req.admin.username,
        action: 'ip_ban_added',
        target: ip,
        req,
        status: 'ok',
        details: reason
      });
      return res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
    } catch {
      return res.status(409).json({ error: 'IP tersebut sudah ada di daftar blokir.' });
    }
  });

  router.delete('/blocklist/:id', (req, res) => {
    const id = parseInteger(req.params.id, { min: 1, max: 100000000 });
    if (id === null) return res.status(400).json({ error: 'ID tidak valid.' });
    const row = db.prepare('SELECT ip_address FROM ip_blocklist WHERE id = ?').get(id);
    if (!row) return res.status(404).json({ error: 'Data tidak ditemukan.' });
    db.prepare('DELETE FROM ip_blocklist WHERE id = ?').run(id);
    logAudit(db, {
      actor: req.admin.username,
      action: 'ip_ban_removed',
      target: row.ip_address,
      req,
      status: 'ok'
    });
    return res.json({ ok: true });
  });

  // JSON Backup Snapshot (Products + Settings)
  router.get('/backup', (req, res) => {
    const products = db.prepare('SELECT * FROM products ORDER BY id ASC').all();
    const settings = getAllSettings(db);
    logAudit(db, {
      actor: req.admin.username,
      action: 'backup_exported',
      req,
      status: 'ok'
    });
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="mgstore-backup-${new Date().toISOString().slice(0, 10)}.json"`
    );
    res.send(JSON.stringify({ exportedAt: new Date().toISOString(), settings, products }, null, 2));
  });

  return router;
}

function sanitizeUploadedImagePath(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  // Only allow strict local UUID uploaded image paths or vetted static catalog images
  if (
    /^\/uploads\/[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(trimmed) ||
    /^\/assets\/catalog\/[a-z0-9-]+\.(jpg|png|webp)$/i.test(trimmed)
  ) {
    return trimmed;
  }
  return '';
}

function safeDeleteUpload(uploadsDir, publicPath) {
  if (!/^\/uploads\/[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(publicPath)) return;
  const filename = path.basename(publicPath);
  const fullPath = path.resolve(uploadsDir, filename);
  const resolvedRoot = path.resolve(uploadsDir);
  if (fullPath.startsWith(resolvedRoot + path.sep) && fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch {
      // ignore cleanup error
    }
  }
}

module.exports = { createAdminRouter };

'use strict';

const express = require('express');
const rateLimit = require('express-rate-limit');
const { getAllSettings } = require('../db');
const {
  getClientIp,
  generateToken,
  sha256,
  parseInteger,
  validateInquiryInput,
  parseImageList,
  logAudit
} = require('../security');

function generateTrackingCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const hex = generateToken(6);
  let code = 'MG-';
  for (let i = 0; i < 6; i += 1) {
    code += chars[parseInt(hex.slice(i * 2, i * 2 + 2), 16) % chars.length];
  }
  return code;
}

function createPublicRouter(db) {
  const router = express.Router();

  const inquiryLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 6,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Terlalu banyak permintaan. Coba lagi dalam 15 menit.' }
  });

  // Public store settings & catalog
  router.get('/store', (req, res) => {
    const settings = getAllSettings(db);
    const products = db
      .prepare(
        `SELECT id, name, brand, spec, battery, condition_label, condition_notes,
                warranty, price, original_price, sold, featured, image_path, images, created_at
         FROM products
         ORDER BY sold ASC, featured DESC, id DESC`
      )
      .all()
      .map((p) => ({
        ...p,
        sold: Boolean(p.sold),
        featured: Boolean(p.featured),
        images: parseImageList(p.images, p.image_path)
      }));

    res.set('Cache-Control', 'no-store');
    res.json({ settings, products });
  });

  // Single product detail
  router.get('/products/:id', (req, res) => {
    const id = parseInteger(req.params.id, { min: 1, max: 100000000 });
    if (id === null) return res.status(400).json({ error: 'ID produk tidak valid.' });

    const product = db
      .prepare(
        `SELECT id, name, brand, spec, battery, condition_label, condition_notes,
                warranty, price, original_price, sold, featured, image_path, created_at
         FROM products WHERE id = ?`
      )
      .get(id);

    if (!product) return res.status(404).json({ error: 'Produk tidak ditemukan.' });

    res.json({
      product: {
        ...product,
        sold: Boolean(product.sold),
        featured: Boolean(product.featured)
      }
    });
  });

  // Public inquiry / order / trade-in form submission
  router.post('/inquiries', inquiryLimiter, (req, res) => {
    const result = validateInquiryInput(req.body);
    if (!result.ok) {
      if (result.spam) {
        logAudit(db, {
          actor: 'bot',
          action: 'inquiry_honeypot_blocked',
          req,
          status: 'blocked',
          details: 'Honeypot field filled'
        });
        // Silently pretend success to waste bot time, or return 400
        return res.status(400).json({ error: 'Permintaan tidak valid.' });
      }
      return res.status(400).json({ error: result.errors[0], errors: result.errors });
    }

    const { type, customer_name, customer_wa, product_id, device_info, message } = result.data;

    if (product_id !== null) {
      const exists = db.prepare('SELECT id FROM products WHERE id = ?').get(product_id);
      if (!exists) {
        return res.status(400).json({ error: 'Produk yang dipilih tidak ditemukan.' });
      }
    }

    const ipHash = sha256(getClientIp(req)).slice(0, 24);
    const trackingCode = generateTrackingCode();
    const info = db
      .prepare(
        `INSERT INTO inquiries (type, customer_name, customer_wa, product_id, device_info, message, ip_hash, tracking_code)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(type, customer_name, customer_wa, product_id, device_info, message, ipHash, trackingCode);

    logAudit(db, {
      actor: 'customer',
      action: 'inquiry_created',
      target: `inquiry:${info.lastInsertRowid}`,
      req,
      status: 'ok',
      details: `type=${type} track=${trackingCode}`
    });

    return res.status(201).json({
      ok: true,
      id: Number(info.lastInsertRowid),
      tracking_code: trackingCode,
      message: `Permintaan diterima! Kode Tiket Kamu: ${trackingCode}. Admin MG STORE akan segera menghubungi kamu.`
    });
  });

  // Public Ticket / Service Repair Status Tracker (privacy-safe: masks customer name & hides WA)
  const trackLimiter = rateLimit({
    windowMs: 5 * 60 * 1000,
    max: 25,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Terlalu banyak pengecekan tiket. Coba lagi sebentar lagi.' }
  });

  router.get('/track/:code', trackLimiter, (req, res) => {
    const code = String(req.params.code || '').trim().toUpperCase();
    if (!/^MG-[A-Z0-9]{6}$/.test(code)) {
      return res.status(400).json({ error: 'Format kode tiket tidak valid (contoh: MG-8K4P2X).' });
    }

    const row = db
      .prepare(
        `SELECT i.tracking_code, i.type, i.customer_name, i.device_info, i.status, i.admin_notes,
                i.created_at, p.name AS product_name
         FROM inquiries i
         LEFT JOIN products p ON p.id = i.product_id
         WHERE i.tracking_code = ?`
      )
      .get(code);

    if (!row) {
      return res.status(404).json({ error: 'Kode tiket tidak ditemukan. Pastikan kode sudah benar.' });
    }

    const parts = String(row.customer_name || 'Pelanggan').trim().split(/\s+/);
    const maskedName = parts
      .map((w) => (w.length <= 2 ? w[0] + '*' : w.slice(0, 2) + '*'.repeat(Math.min(4, w.length - 2))))
      .join(' ');

    res.set('Cache-Control', 'no-store');
    return res.json({
      ticket: {
        tracking_code: row.tracking_code,
        type: row.type,
        customer_masked: maskedName,
        device_info: row.device_info || row.product_name || 'Unit Pelanggan',
        status: row.status,
        admin_notes: row.admin_notes || '',
        created_at: row.created_at
      }
    });
  });

  return router;
}

module.exports = { createPublicRouter };

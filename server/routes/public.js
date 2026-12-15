'use strict';

const express = require('express');
const rateLimit = require('express-rate-limit');
const { getAllSettings } = require('../db');
const {
  getClientIp,
  sha256,
  parseInteger,
  validateInquiryInput,
  parseImageList,
  logAudit
} = require('../security');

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
    const info = db
      .prepare(
        `INSERT INTO inquiries (type, customer_name, customer_wa, product_id, device_info, message, ip_hash)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(type, customer_name, customer_wa, product_id, device_info, message, ipHash);

    logAudit(db, {
      actor: 'customer',
      action: 'inquiry_created',
      target: `inquiry:${info.lastInsertRowid}`,
      req,
      status: 'ok',
      details: `type=${type}`
    });

    return res.status(201).json({
      ok: true,
      id: Number(info.lastInsertRowid),
      message: 'Permintaan berhasil dikirim! Admin MG STORE akan segera menghubungi kamu.'
    });
  });

  return router;
}

module.exports = { createPublicRouter };

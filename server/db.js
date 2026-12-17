'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { hashPassword } = require('./security');

const DEFAULT_SETTINGS = {
  wa: '62882003805792',
  tel: '0882-0038-05792',
  ig: 'mgstore',
  jam: 'Buka 24 jam, setiap hari',
  lokasi: 'COD dan kirim ke seluruh Indonesia',
  stat_sold: '500+',
  stat_rating: '4,9/5',
  stat_checks: '20+'
};

const SEED_GALLERY = require('./gallery.json');

const SEED_PRODUCTS = [
  {
    name: 'Galaxy A36 5G',
    brand: 'Samsung',
    spec: '8/256GB · 5G',
    battery: 'Awet',
    condition_label: 'Normal pemakaian',
    condition_notes: 'Ada box (pemakaian baru ±1 tahun). Dent sedikit di body & lecet pemakaian wajar. No riwayat service (belum pernah bongkar), masih dapat update software resmi 6 tahun. Garansi resmi off. Harga Rp4.200.000 bisa nego!',
    warranty: 'Garansi resmi off · Bisa Nego',
    price: 4200000,
    original_price: 0,
    sold: 0,
    featured: 1,
    image_path: '/assets/catalog/galaxy-a36-5g.jpg'
  },
  {
    name: 'Redmi Note 11 Pro 5G',
    brand: 'Xiaomi',
    spec: '8/128GB · 5G',
    battery: 'Awet',
    condition_label: 'Mulus',
    condition_notes: 'Fullset lengkap ada box & charger original, kamera 108MP, jaringan 5G, seluruh fungsi normal siap pakai. Harga Rp2.000.000 bisa nego!',
    warranty: 'Fullset Box+Cas · Nego',
    price: 2000000,
    original_price: 0,
    sold: 0,
    featured: 1,
    image_path: '/assets/catalog/redmi-note-11-pro-5g.jpg'
  },
  {
    name: 'Note 10 Pro NFC',
    brand: 'Infinix',
    spec: '8/128GB · NFC',
    battery: 'Awet',
    condition_label: 'Normal pemakaian',
    condition_notes: 'Ada box, RAM 8GB ROM 128GB sudah NFC, minus pemakaian wajar saja, seluruh fungsi normal siap pakai. Harga Rp1.400.000 bisa nego!',
    warranty: 'Ada Box · Bisa Nego',
    price: 1400000,
    original_price: 0,
    sold: 0,
    featured: 0,
    image_path: '/assets/catalog/infinix-note-10-pro-nfc.jpg'
  },
  {
    name: 'Galaxy A04s',
    brand: 'Samsung',
    spec: '4/64GB',
    battery: 'Awet',
    condition_label: 'Normal pemakaian',
    condition_notes: 'Ada box, body aman dengan lecet pemakaian wajar, seluruh fungsi normal siap pakai. Harga Rp1.200.000 bisa nego!',
    warranty: 'Ada Box · Bisa Nego',
    price: 1200000,
    original_price: 0,
    sold: 0,
    featured: 0,
    image_path: '/assets/catalog/galaxy-a04s.jpg'
  }
];

function initDatabase(dbPath) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'owner',
      failed_attempts INTEGER NOT NULL DEFAULT 0,
      locked_until TEXT DEFAULT NULL,
      must_change_password INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      admin_id INTEGER NOT NULL,
      csrf_token TEXT NOT NULL,
      ip_address TEXT NOT NULL,
      user_agent TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      brand TEXT NOT NULL,
      spec TEXT NOT NULL DEFAULT '',
      battery TEXT NOT NULL DEFAULT '',
      condition_label TEXT NOT NULL DEFAULT 'Mulus',
      condition_notes TEXT NOT NULL DEFAULT '',
      warranty TEXT NOT NULL DEFAULT 'Garansi toko 14 hari',
      price INTEGER NOT NULL,
      original_price INTEGER NOT NULL DEFAULT 0,
      sold INTEGER NOT NULL DEFAULT 0,
      featured INTEGER NOT NULL DEFAULT 0,
      image_path TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS inquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL DEFAULT 'trade_in',
      customer_name TEXT NOT NULL,
      customer_wa TEXT NOT NULL,
      product_id INTEGER DEFAULT NULL,
      device_info TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new',
      ip_hash TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS store_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor TEXT NOT NULL,
      action TEXT NOT NULL,
      target TEXT NOT NULL DEFAULT '',
      ip_address TEXT NOT NULL DEFAULT '',
      user_agent TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'ok',
      details TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ip_blocklist (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ip_address TEXT NOT NULL UNIQUE,
      reason TEXT NOT NULL DEFAULT 'Blocked by admin',
      blocked_by TEXT NOT NULL DEFAULT 'admin',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_admin ON sessions(admin_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_exp ON sessions(expires_at);
    CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand);
    CREATE INDEX IF NOT EXISTS idx_inquiries_status ON inquiries(status);
    CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_blocklist_ip ON ip_blocklist(ip_address);
  `);

  // Seed initial admin if none exists
  const adminCount = db.prepare('SELECT COUNT(*) AS cnt FROM admins').get().cnt;
  if (adminCount === 0) {
    const username = (process.env.ADMIN_USERNAME || 'admin').trim();
    const initialPassword = process.env.ADMIN_INITIAL_PASSWORD || 'MgStore#2026!Secure';
    db.prepare(
      `INSERT INTO admins (username, password_hash, role, must_change_password)
       VALUES (?, ?, 'owner', 1)`
    ).run(username, hashPassword(initialPassword));
  }

  // Migration: multi-photo gallery column
  if (!db.prepare('PRAGMA table_info(products)').all().some((c) => c.name === 'images')) {
    db.exec("ALTER TABLE products ADD COLUMN images TEXT NOT NULL DEFAULT '[]'");
  }

  // Migration: tracking_code & admin_notes on inquiries
  const inqCols = db.prepare('PRAGMA table_info(inquiries)').all().map((c) => c.name);
  if (!inqCols.includes('tracking_code')) {
    db.exec("ALTER TABLE inquiries ADD COLUMN tracking_code TEXT NOT NULL DEFAULT ''");
  }
  if (!inqCols.includes('admin_notes')) {
    db.exec("ALTER TABLE inquiries ADD COLUMN admin_notes TEXT NOT NULL DEFAULT ''");
  }
  db.exec('CREATE INDEX IF NOT EXISTS idx_inquiries_track ON inquiries(tracking_code)');

  // Seed store settings
  const upsertSetting = db.prepare(
    `INSERT OR IGNORE INTO store_settings (key, value) VALUES (?, ?)`
  );
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
    upsertSetting.run(k, v);
  }

  // Seed initial catalog products if empty
  const prodCount = db.prepare('SELECT COUNT(*) AS cnt FROM products').get().cnt;
  if (prodCount === 0) {
    const insertProd = db.prepare(`
      INSERT INTO products
      (name, brand, spec, battery, condition_label, condition_notes, warranty, price, original_price, sold, featured, image_path, images)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const p of SEED_PRODUCTS) {
      insertProd.run(
        p.name,
        p.brand,
        p.spec,
        p.battery,
        p.condition_label,
        p.condition_notes,
        p.warranty,
        p.price,
        p.original_price,
        p.sold,
        p.featured,
        (SEED_GALLERY[p.name] || [p.image_path || ''])[0] || '',
        JSON.stringify(SEED_GALLERY[p.name] || [])
      );
    }
  }

  // Clean expired sessions on startup
  db.prepare(`DELETE FROM sessions WHERE datetime(expires_at) <= datetime('now')`).run();

  return db;
}

function getAllSettings(db) {
  const rows = db.prepare('SELECT key, value FROM store_settings').all();
  const result = { ...DEFAULT_SETTINGS };
  for (const r of rows) {
    result[r.key] = r.value;
  }
  return result;
}

module.exports = { initDatabase, getAllSettings };

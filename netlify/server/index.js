'use strict';

const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../../server/index');

process.env.NODE_ENV = process.env.NODE_ENV || 'production';
process.env.TRUST_PROXY = '1';

// Netlify Server filesystem is read-only except /tmp (os.tmpdir())
const runtimeDir = path.join(os.tmpdir(), 'mgstore-runtime');
const dbPath = path.join(runtimeDir, 'mgstore.db');
const uploadsDir = path.join(runtimeDir, 'uploads');

const { app } = createApp({ dbPath, uploadsDir });
const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`MG STORE Netlify Server listening on port ${PORT} (db=${dbPath})`);
});

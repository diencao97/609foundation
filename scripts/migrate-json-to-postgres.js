const fs = require('node:fs');
require('./load-env');
const path = require('node:path');
const { Pool } = require('pg');
const { createStorage } = require('../storage');

const databaseUrl = process.env.DATABASE_URL;
const source = process.argv[2] || path.join(__dirname, '..', 'data', 'db.json');
if (!databaseUrl) { console.error('Thiếu DATABASE_URL.'); process.exit(1); }
if (!fs.existsSync(source)) { console.error(`Không tìm thấy file dữ liệu: ${source}`); process.exit(1); }

(async () => {
  const pool = new Pool({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } });
  const data = JSON.parse(fs.readFileSync(source, 'utf8'));
  const storage = createStorage({ pool, seed: data, root: path.join(__dirname, '..') });
  await storage.init(data);
  console.log(`Đã migrate ${source} vào các bảng PostgreSQL chuẩn.`);
  await pool.end();
})().catch(error => { console.error(error); process.exit(1); });

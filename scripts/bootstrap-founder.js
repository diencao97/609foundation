require('./load-env');
const crypto = require('node:crypto');
const { Pool } = require('pg');
const path = require('node:path');
const { createStorage } = require('../storage');

const { DATABASE_URL, FOUNDER_EMAIL, FOUNDER_NAME = 'Founder 609', FOUNDER_PASSWORD } = process.env;
if (!DATABASE_URL || !FOUNDER_EMAIL || !FOUNDER_PASSWORD || FOUNDER_PASSWORD.length < 12) {
  console.error('Cần DATABASE_URL, FOUNDER_EMAIL và FOUNDER_PASSWORD (tối thiểu 12 ký tự).');
  process.exit(1);
}

function hashPassword(password) { const salt = crypto.randomBytes(16).toString('hex'); return `${salt}:${crypto.scryptSync(password, salt, 64).toString('hex')}`; }
(async () => {
  const pool = new Pool({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: false } });
  const storage = createStorage({ pool, seed: { users: [], projects: [], ideas: [], comments: [], finance: { monthlyReports: [] }, projectReports: [], governance: { councilSize: 5, approvalThreshold: .6, term: '12 tháng', daoLink: 'https://dao.609.foundation', councilElectionQuorum: .5, recallQuorum: .6 }, councilProposals: [], activities: [] }, root: path.join(__dirname, '..') });
  const loaded = await storage.load();
  if (!loaded.state.users.length) throw new Error('Chưa có dữ liệu PostgreSQL. Hãy chạy npm run migrate:postgres trước.');
  const db = loaded.state;
  db.users ||= [];
  let user = db.users.find(item => item.email === FOUNDER_EMAIL.toLowerCase());
  if (user && user.role !== 'founder' && user.role !== 'member') throw new Error('Email đã thuộc một tài khoản quản trị khác.');
  if (!user) user = { id: `user_${crypto.randomUUID()}`, name: FOUNDER_NAME, email: FOUNDER_EMAIL.toLowerCase(), createdAt: new Date().toISOString() }, db.users.push(user);
  user.name = FOUNDER_NAME; user.role = 'founder'; user.passwordHash = hashPassword(FOUNDER_PASSWORD);
  await storage.save(db, loaded.version);
  console.log(`Đã tạo/cập nhật founder production: ${user.email}`);
  await pool.end();
})().catch(error => { console.error(error.message); process.exit(1); });

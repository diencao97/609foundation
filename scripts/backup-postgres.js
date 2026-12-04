require('./load-env');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

if (!process.env.DATABASE_URL) { console.error('Thiếu DATABASE_URL.'); process.exit(1); }
const output = process.argv[2] || path.join('backups', `609-foundation-${new Date().toISOString().replace(/[:.]/g, '-')}.sql`);
fs.mkdirSync(path.dirname(output), { recursive: true });
const child = spawn('pg_dump', [process.env.DATABASE_URL, '--format=custom', '--file', output], { stdio: 'inherit', shell: process.platform === 'win32' });
child.on('exit', code => { if (code === 0) console.log(`Đã tạo backup: ${output}`); process.exit(code || 0); });

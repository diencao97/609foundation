const { spawn } = require('node:child_process');
const crypto = require('node:crypto');

const port = String(3200 + Math.floor(Math.random() * 300));
const base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['server.js'], { cwd: __dirname + '/..', env: { ...process.env, PORT: port, NODE_ENV: 'development', DATABASE_URL: '', SESSION_SECRET: 'smoke-test-session-secret' }, stdio: ['ignore', 'pipe', 'pipe'] });
let serverOutput = '';
server.stdout.on('data', chunk => { serverOutput += chunk.toString(); });
server.stderr.on('data', chunk => { serverOutput += chunk.toString(); });
let passed = 0;

function assert(condition, message) { if (!condition) throw new Error(message); passed += 1; console.log(`✓ ${message}`); }
async function waitForServer() { for (let i = 0; i < 120; i += 1) { if (server.exitCode !== null) throw new Error(`Server dừng sớm (exit ${server.exitCode}).\n${serverOutput}`); try { const r = await fetch(`${base}/api/health`); if (r.ok) return; } catch {} await new Promise(resolve => setTimeout(resolve, 150)); } throw new Error(`Server không khởi động kịp.\n${serverOutput}`); }
function client() { let cookie = ''; return async (path, options = {}) => { const headers = { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) }; if (cookie) headers.Cookie = cookie; const response = await fetch(`${base}${path}`, { ...options, headers }); const setCookie = response.headers.get('set-cookie'); if (setCookie) cookie = setCookie.split(';')[0]; let data = {}; try { data = await response.json(); } catch {} return { status: response.status, data }; }; }
async function expectStatus(request, path, status, options, label) { const result = await request(path, options); assert(result.status === status, `${label} (${result.status})`); return result; }

(async () => {
  try {
    await waitForServer();
    const anonymous = client();
    await expectStatus(anonymous, '/api/health', 200, {}, 'health check');
    const election = await expectStatus(anonymous, '/api/elections/current', 200, {}, 'lấy kỳ bầu Hội đồng hiện tại');
    assert(election.data.election?.seats === 6 && election.data.election?.quorum === 0.7, 'kỳ bầu dùng 6 ghế và quorum 70%');
    await expectStatus(anonymous, '/api/members', 401, {}, 'chặn truy cập quản trị khi chưa đăng nhập');
    await expectStatus(anonymous, '/index.html', 200, {}, 'trang chủ trả về');
    await expectStatus(anonymous, '/dashboard.html', 200, {}, 'dashboard trả về');
    await expectStatus(anonymous, '/council.html', 200, {}, 'workspace Hội đồng trả về');
    await expectStatus(anonymous, '/founder.html', 200, {}, 'workspace Founder trả về');

    const member = client();
    await expectStatus(member, '/api/auth/login', 200, { method: 'POST', body: JSON.stringify({ email: 'member1@609.foundation', password: 'Member@609123' }) }, 'member đăng nhập');
    const title = `Ý tưởng kiểm thử ${crypto.randomUUID()}`;
    const created = await expectStatus(member, '/api/ideas', 201, { method: 'POST', body: JSON.stringify({ title, description: 'Mô tả ý tưởng kiểm thử đủ dài để vượt qua validation.' }) }, 'member gửi ý tưởng');
    const ideaId = created.data.idea.id;
    await expectStatus(member, `/api/ideas/${ideaId}/vote`, 409, { method: 'POST' }, 'chặn vote khi chưa được Hội đồng mở');
    await expectStatus(member, `/api/ideas/${ideaId}/comments`, 201, { method: 'POST', body: JSON.stringify({ text: 'Góp ý tự động cho ý tưởng kiểm thử.' }) }, 'member gửi góp ý');
    await expectStatus(member, '/api/members/council', 410, { method: 'POST', body: JSON.stringify({ userId: 'demo_member_25', active: true }) }, 'chặn Founder-style endpoint cũ');

    for (const [index, name] of ['an', 'linh', 'quan', 'mai', 'vy'].entries()) {
      const council = client();
      await expectStatus(council, '/api/auth/login', 200, { method: 'POST', body: JSON.stringify({ email: `${name}@609.foundation`, password: 'Council@609123' }) }, `Council ${index + 1} đăng nhập`);
      await expectStatus(council, `/api/ideas/${ideaId}/review`, 200, { method: 'POST', body: JSON.stringify({ decision: 'approve', note: 'Review tự động.' }) }, `Council ${index + 1} review`);
    }
    const ideas = await expectStatus(member, '/api/ideas', 200, {}, 'lấy danh sách ý tưởng');
    const opened = ideas.data.ideas.find(idea => idea.id === ideaId);
    assert(opened.status === 'voting', 'ý tưởng mở vote sau khi Hội đồng vượt 60%');
    await expectStatus(member, `/api/ideas/${ideaId}/vote`, 200, { method: 'POST' }, 'member vote ý tưởng');
    await expectStatus(member, `/api/ideas/${ideaId}/vote`, 409, { method: 'POST' }, 'chặn vote trùng');

    const founder = client();
    await expectStatus(founder, '/api/auth/login', 200, { method: 'POST', body: JSON.stringify({ email: 'founder@609.foundation', password: 'Founder@609123' }) }, 'Founder đăng nhập');
    const month = `TEST-${Date.now()}`;
    await expectStatus(founder, '/api/finance/reports', 201, { method: 'POST', body: JSON.stringify({ month, income: 0, expenses: 1, note: 'Smoke test.' }) }, 'Founder cập nhật tài chính');
    await expectStatus(founder, '/api/projects/project_001/reports', 201, { method: 'POST', body: JSON.stringify({ period: month, progress: 36, headline: 'Smoke test', details: 'Báo cáo kiểm thử.' }) }, 'Founder cập nhật tiến độ');

    const proposal = await expectStatus(member, '/api/governance/council-proposals', 201, { method: 'POST', body: JSON.stringify({ type: 'elect', targetUserId: 'demo_member_25', reason: 'Đề xuất kiểm thử bầu Hội đồng.' }) }, 'member tạo đề xuất bầu Hội đồng');
    await expectStatus(member, `/api/governance/council-proposals/${proposal.data.proposal.id}/vote`, 200, { method: 'POST', body: JSON.stringify({ choice: 'yes' }) }, 'member vote đề xuất Hội đồng');
    await expectStatus(member, `/api/governance/council-proposals/${proposal.data.proposal.id}/vote`, 409, { method: 'POST', body: JSON.stringify({ choice: 'yes' }) }, 'chặn vote Hội đồng trùng');

    const temp = client();
    const tempEmail = `test-${Date.now()}@609.foundation`;
    await expectStatus(temp, '/api/auth/register', 201, { method: 'POST', body: JSON.stringify({ name: 'Temp Test', email: tempEmail, password: 'Before@609123' }) }, 'đăng ký tài khoản test');
    await expectStatus(temp, '/api/auth/change-password', 200, { method: 'POST', body: JSON.stringify({ currentPassword: 'Before@609123', newPassword: 'After@609123' }) }, 'đổi mật khẩu');
    await expectStatus(temp, '/api/auth/logout', 200, { method: 'POST' }, 'đăng xuất');
    console.log(`\nSmoke test hoàn tất: ${passed} kiểm tra đạt.`);
  } catch (error) { console.error(`\nSmoke test thất bại: ${error.message}`); process.exitCode = 1; }
  finally { server.kill(); }
})();

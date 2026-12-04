# 609 Foundation

Backend MVP cho cộng đồng 609 Foundation.

## Chạy local

Yêu cầu Node.js 20+.

```powershell
npm run check
npm start
```

Mở `http://127.0.0.1:3000`.

## Tài khoản kiểm thử local

Các tài khoản này chỉ được seed khi `NODE_ENV` không phải `production`:

- Member: `demo@609.foundation` / `Member@609123`
- Founder: `founder@609.foundation` / `Founder@609123`
- Council: `an@609.foundation` / `Council@609123`
- 25 thành viên mô phỏng: `member1@609.foundation` đến `member25@609.foundation` / `Member@609123`

Không dùng các mật khẩu này khi triển khai thật.

Production dùng PostgreSQL qua `DATABASE_URL`. Local không có `DATABASE_URL` sẽ chạy dữ liệu memory để demo; dữ liệu này không dùng cho production.

Production hiện dùng schema quan hệ trong `db/schema.sql`; dữ liệu không còn được server đọc/ghi từ JSON blob. `state_meta.version` giúp phát hiện xung đột ghi đồng thời và trả `409` thay vì ghi đè im lặng.

Nếu cần chuyển dữ liệu cũ từ `data/db.json`:

```powershell
$env:DATABASE_URL="postgresql://..."
npm run migrate:postgres
```

## Các khu vực

- `/dashboard.html` — dashboard thành viên.
- `/council.html` — workspace Hội đồng; API tự chặn người không có role `council`.
- `/founder.html` — cập nhật báo cáo và đổi mật khẩu; API chỉ cho `founder/admin`.
- `/legal.html` — điều khoản, bảo mật, phí thành viên và governance.

## API chính

- `POST /api/auth/register`, `/api/auth/login`, `/api/auth/logout`.
- `POST /api/auth/change-password`.
- `POST /api/auth/founder-setup` — khởi tạo founder với `FOUNDER_SETUP_TOKEN`.
- `GET/POST /api/ideas`.
- `POST /api/ideas/:id/review` — chỉ Hội đồng; mở vote khi approve > 60%.
- `POST /api/ideas/:id/vote` — chống vote trùng.
- `GET/POST /api/ideas/:id/comments`.
- `GET/POST /api/projects/:id/reports`.
- `GET/POST /api/finance/reports`.
- `GET /api/governance`, `GET /api/members`.
- `GET /api/elections/current` — kỳ bầu Hội đồng, danh sách ứng viên và quorum.
- `POST /api/elections/:id/nominate`, `/candidates/:id/endorse`, `/vote`, `/finalize` — đề cử, đạt 50 lượt ủng hộ, bầu top 6 và chốt kết quả.
- `POST /api/elections/open-by-election` — mở bầu bổ sung khi còn ghế trống.

## Triển khai

Đã có `vercel.json`, `api/index.js`, `Dockerfile` và `.env.example`. Trên Vercel, kết nối một PostgreSQL Marketplace như Neon/Supabase, đặt `DATABASE_URL`, `SESSION_SECRET`, `FOUNDER_SETUP_TOKEN` ở Production, chạy migration rồi gọi `/api/auth/founder-setup` một lần để tạo founder thật. Dữ liệu PostgreSQL cần bật backup/point-in-time recovery ở nhà cung cấp database; không commit secret hoặc tài khoản demo production.

Rate limit dùng Upstash Redis nếu có `UPSTASH_REDIS_REST_URL` và `UPSTASH_REDIS_REST_TOKEN`; nếu thiếu, local mới fallback về memory. Xem thêm [production runbook](docs/production-runbook.md) và [legal review checklist](docs/legal-review-vietnam.md).

## Quy trình cập nhật

Repository nên để trên GitHub và kết nối với Vercel. Mỗi Pull Request/branch sẽ tạo Preview; chỉ merge vào `main` sau khi kiểm tra xong mới tạo Production deployment. GitHub Actions chạy `npm ci`, `npm run check` và `npm run test:smoke` tự động.

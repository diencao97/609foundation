# 609 Foundation production runbook

## Staging

1. Provision PostgreSQL with backup/PITR enabled.
2. Set `DATABASE_URL`, `SESSION_SECRET`, `FOUNDER_SETUP_TOKEN`, `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
3. Run `npm run migrate:postgres` once against the staging database.
4. Run `npm run test:concurrency` and `npm run test:smoke`.
5. Inspect Vercel preview logs and verify login, idea review, voting, finance and council governance manually.

## Production release

- Promote only a passing preview deployment.
- Create a database backup before migration.
- Deploy with Vercel Deployment Protection enabled for preview.
- Keep the previous deployment available for instant rollback.
- Rotate `FOUNDER_SETUP_TOKEN` after the one-time founder bootstrap.
- Never enable demo accounts in production.

## Backup and rollback

Run `npm run backup:postgres` before schema changes. Database PITR must be enabled at the PostgreSQL provider; the application cannot switch it on through Vercel. Roll back the Vercel deployment first, then restore the database only if the migration changed data and the backup has been validated.

## Monitoring

The API emits JSON request/error logs and accepts `ERROR_WEBHOOK_URL` for an alert webhook. Configure a durable log drain or Sentry-equivalent in Vercel; do not rely only on ephemeral function logs.

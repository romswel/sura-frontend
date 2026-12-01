# Work log

Newest on top. 3–8 lines per entry: what changed, what was checked, what's still open.

## 2026-12-01 · Supabase connected, tables created

- Owners added the database password to `sura-backend/.env`. Connected (Postgres 17, Tokyo).
- `npm run db:migrate` applied 0001 + 0002. 32 tables, all RLS on, no anon/authenticated
  grants; REST with the publishable key returns permission denied.
- Found: through the transaction pooler, parameterless queries queued behind another query on
  the same connection never return. Fix: one query at a time per Db in `src/db/postgres.ts`.
- Live write check (sign-up, inquiry, chat, convert, task, vault, quote, dashboards) passed and
  all throwaway rows were deleted. ~1–2 s per step from a PC in PH; Workers should be faster.
- Open: `wrangler login`, Worker deploy, Pages binding, push.

## 2026-12-01 · v1.0 rebuild

- Rebuilt both repos from scratch. Website: separate public pages, template store with live
  drawn previews, 5-step inquiry that creates the account, client/team/admin/owner portal.
- API: Hono on Cloudflare Workers, Supabase Postgres via postgres.js, PGlite for tests.
  Accounts (PBKDF2, HttpOnly cookie sessions), roles, inquiries/CRM, projects, tasks, chat,
  vault, quotes, reviews, posts, FAQ, settings, stats, audit log.
- Checked: 30 API tests, Worker dry-run bundle, frontend lint/types/build, 8 Playwright
  journeys, screenshots at 1440/390/320 in both themes for every role.
- Open: Supabase URL + connection string from owners, `wrangler login`, first deploy.
- Brain rebuilt: CLAUDE.md, docs, five skills, assistant memory. Old research docs removed
  (still in Git history before this commit).

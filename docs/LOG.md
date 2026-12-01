# Work log

Newest on top. 3–8 lines per entry: what changed, what was checked, what's still open.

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

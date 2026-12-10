# Sura: what's true right now

Last updated: 2026-12-01. Keep this short and current. Replace old lines instead of adding
"update:" notes underneath them. History goes in `LOG.md`, reasons in `DECISIONS.md`.

## The business

- Two friends starting a web studio, zero budget. Goal: first paying client.
- Who we build for: small businesses with no website, or stuck on a store builder.
- The pitch: a real website shaped around the business, a client account to follow everything,
  and room to add features later.
- Contact details: **blank on purpose** until the owners add them (Website content → Contact).
- Location, prices, team bios: not decided / not given. Don't make them up.

## What's built (v1.0, 2026-12-01)

Public site (separate pages, not one long scroll):

- Home, Templates (store with search, category, kind of site, feature filter, sort, saved),
  Template detail (live clickable preview, desktop/tablet/phone, full-screen preview),
  What we do, About (story + team from the database), Reviews & testimonials, FAQ (searchable),
  Contact (5-step project inquiry that also creates the account, or a quick question without
  an account), Updates (posts by kind), Privacy, sign in / sign up / reset / first-time setup.
- Dark (default), light and "match device" themes.

Signed-in area `/app`:

- Clients: home with next steps (never empty: onboarding checklist, saved templates, "message the
  team"), inquiries with their own chat, projects (overview with stages + milestones + timeline,
  chat, scope requests, design notes, live preview with device sizes, approvals, files & links,
  encrypted logins vault, quotes they can accept), leave a review after launch.
- Team (employee+): dashboard, inquiry pipeline (stages, owner, follow-up date, team notes,
  convert to project), clients CRM, projects incl. task board/list with comments, team-only chat,
  people, notes; My tasks; team messenger (direct + groups); Ctrl+K jump.
- Admin: template editor with live preview, website content (Updates posts, FAQ, review
  moderation, contacts, announcement bar, "taking new projects" switch, inquiry choices), team
  (invite links, About page profiles, reset links).
- Owner (superadmin): Overview stats, Accounts (roles, pause, sign out, delete), Activity log.
- Notifications bell + page, unread badges, toasts for new notifications.

## Live status

- Heads-up: a local `npm run dev` in sura-backend with `DATABASE_URL` in `.env` runs against the
  LIVE database and applies new migrations on start (0003/0004 went live this way).

- Website on Cloudflare Pages: https://sura-frontend-3wf.pages.dev (v1.3 live 2026-12-11;
  `/api` reaches the Worker through the `API` service binding in `wrangler.toml`).
- API on Cloudflare Workers: https://sura-backend.reedleylopez.workers.dev (v1.3 deployed
  2026-12-11 by pushing main). Secrets set: `DATABASE_URL`, `VAULT_KEY`, `SETUP_TOKEN`. Pushing main also
  redeploys through Workers Builds.
- Owner account: not created yet. Open `/setup` with the `SETUP_TOKEN` from
  `sura-backend/.env`, then delete that secret (`npx wrangler secret delete SETUP_TOKEN`).
- Updates page: "Sura is open" (announcement, pinned), "Version 1.0: the new Sura" (full
  changelog) "Small fixes after launch" (v1.0.1), v1.1, v1.2 and "Profile photos and a tidier account
  area" (v1.3). Sources in `sura-backend/updates/`.
- Sign-ups are limited to 8 per hour per address. Live testing from one computer hits it fast;
  clear `rate_limits` after cleaning up `live-check-` data.
- Database: **Supabase (Postgres 17)**, project `kftkfcnofwnyfjvucmgi`, region ap-northeast-1
  (Tokyo), Transaction pooler. Keys and `DATABASE_URL` are in `sura-backend/.env` (ignored by
  Git). **Tables created 2026-12-01** (migrations 0001, 0002; 0003 profile photos and 0004
  inquiry reads applied 2026-12-11): 32 tables, RLS on for all, no
  public grants, publishable key gets "permission denied". Starting content is in; no accounts
  yet. A full write check (sign-up → project → vault → quote) passed live and was cleaned up.
- No email provider. Password resets and invites are one-time links the team copies and sends.
- No online payments. Quotes record amounts and status; money moves outside the site.
- No file uploads yet. Files tab takes links (Drive, Dropbox…). Supabase Storage is the plan.

## Checks that passed (2026-12-01)

- Backend `npm run check`: types (Node + Workers) and 31 API tests on real Postgres (PGlite),
  one of them through the production driver (postgres.js over a socket).
- Backend `wrangler deploy --dry-run` bundles (≈72 KB gzipped).
- Frontend `npm run check` (lint, types, build) and `npm run test:e2e`: 8 Playwright journeys.
- Screens checked by hand at 1440, 390 and 320 wide, dark and light, as every role.
- Live Supabase: connection, migrations, lockdown and a full write flow (2026-12-01).
- Live Worker: health, DB reads, sign-up, 6 sign-ins in a row (PBKDF2 fits the free CPU limit),
  signed-in calls; secure HttpOnly cookie confirmed. Test account deleted.
- Not checked: real phones.

## Next

1. Owners: create the owner account at `/setup`, then delete `SETUP_TOKEN`. Invite the
   co-owner as admin from Team. Consider Hyperdrive for faster DB connections (each request
   opens a new DB connection now; ~0.5–1.5 s per page from the Philippines).
2. Fill in contacts, About story, team profiles, prices (template price notes) if wanted.
3. File uploads via Supabase Storage (project files, chat attachments, template images).
4. Email notifications (needs a free email provider).

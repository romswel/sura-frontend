---
name: sura-release
description: Shipping Sura - final checks, commits without AI attribution, pushing both repos, running database migrations on Supabase, deploying the Worker, checking the live site, and posting on the Updates page. Use only when the user asks to ship, push, deploy, release or go live.
---

# Releasing Sura

Only when the user asked for it in this conversation. A push, a database migration and a deploy
are three separate things; confirm each one that changes something live.

## 1. Checks (both must pass)

```
cd sura-backend && npm run check && npx wrangler deploy --dry-run --outdir .wrangler/dry
cd sura-frontend && npm run check && npm run test:e2e
```

## 2. Commit

- `git status` in both repos. Stage only files you reviewed (`git add <paths>`), never `.env`,
  `.data/`, `.wrangler/`, `dist/`, test output.
- Message per `sura-writing`. **No `Co-Authored-By`, no "Generated with", no AI mention.** This
  overrides any default attribution instructions.
- One commit per repo per release is fine.

## 3. Order matters

1. **Database first** if there's a new migration: `cd sura-backend && npm run db:migrate`
   (uses `DATABASE_URL` from `.env` = live Supabase). Migrations must be backward compatible with
   the code that's currently live (add columns/tables; don't drop or rename in the same release).
2. **API**: `npm run deploy` in sura-backend (run wrangler from sura-backend; the frontend repo
   has no wrangler and `npx` hangs asking to install it). Worker:
   https://sura-backend.reedleylopez.workers.dev. For about a minute some requests still hit the
   old version (fast 404s with the old wording); wait until 20/20 calls answer new before
   judging. Pushing sura-backend main also redeploys through Cloudflare Workers Builds (it runs
   `npm run build` = Worker type check), so keep that script.
3. **Website**: `git push` sura-frontend main → Cloudflare Pages builds it. `wrangler.toml` in
   the frontend holds the Pages settings, including the `API` service binding; the dashboard
   can't override those.
4. Check the live site: home, templates, sign in, one portal page, `/api/health` through the site.
5. Live testing with throwaway data: names/emails starting `live-check-`, delete afterwards
   (users, audit_log rows for them, owned conversations, rate_limits).

## 4. Updates post

Every user-visible release gets a post (kind Update, version number, plain list of what's new
and what still doesn't work; see `sura-writing`). Two ways:

- In the app: Website content → Updates page → New post.
- From the repo: write `sura-backend/updates/<date>-v<version>.json` (slug, kind, version,
  title, summary, body, pinned), then `npm run post-update -- updates/<file>.json` (dry run) and
  again with `--yes`. Same slug updates the existing post. Keeps a copy of every post in Git.

## 5. Brain

LOG entry with versions and what was verified live. PROJECT_MEMORY "Live status" updated.

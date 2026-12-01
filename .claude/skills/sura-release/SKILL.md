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
2. **API**: `npm run deploy` in sura-backend, then `curl https://<worker>/api/health`.
3. **Website**: `git push` sura-frontend main → Cloudflare Pages builds it. Push sura-backend
   main too (keeps GitHub in sync; deploy is the wrangler step).
4. Check the live site: home, templates, sign in, one portal page, `/api/health` through the site.

## 4. Updates post

Every user-visible release: Website content → Updates page → New post (kind Update, version
number, plain list of what's new and what still doesn't work). See `sura-writing`.

## 5. Brain

LOG entry with versions and what was verified live. PROJECT_MEMORY "Live status" updated.

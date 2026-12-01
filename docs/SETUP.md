# Setup: local and live

## Run it on your computer

Needs Node 24. Two terminals:

```
cd sura-backend
npm ci
copy .env.example .env      # then fill in VAULT_KEY and SETUP_TOKEN (any long random text)
npm run demo                # optional: practice accounts + a sample project
npm run dev                 # API on http://127.0.0.1:8787

cd sura-frontend
npm ci
npm run dev                 # website on http://127.0.0.1:5173
```

With `DATABASE_URL` empty, the API uses a local practice database in `sura-backend/.data/pglite`
(real Postgres, nothing to install). Delete that folder to start fresh. With `DATABASE_URL` set,
the local API talks to Supabase: careful, that's live data.

Practice logins (local only): `owner`, `admin@example.test`, `employee@example.test`,
`client@example.test`, password `practice-only-123`.

## Put it live (one time)

Everything below is free tier. Do it in this order.

### 1. Supabase (database)

1. In the Supabase project: **Connect → Transaction pooler**. Copy the connection string and put
   your database password in it. It looks like
   `postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres`.
2. Put it in `sura-backend/.env` as `DATABASE_URL=...`.
3. Create the tables: `cd sura-backend && npm run db:migrate`. Check with
   `npm run db:migrate -- --check`. Safe to run again; it only applies new files.
4. In Supabase, Table Editor should show the tables, each with RLS enabled. That's expected:
   only our API reads them.

### 2. Cloudflare Worker (API)

```
cd sura-backend
npx wrangler login
npx wrangler secret put DATABASE_URL     # paste the same connection string
npx wrangler secret put VAULT_KEY        # SAME value as in your .env
npx wrangler secret put SETUP_TOKEN      # any long random text, used once
npm run deploy
```

Note the Worker address it prints (`https://sura-backend.<you>.workers.dev`). Open
`/api/health` on it: it should say `"ok": true`.

Optional, faster: create a Hyperdrive config for the connection string in the Cloudflare
dashboard and add its binding to `wrangler.jsonc` (example in the file comments).

### 3. Cloudflare Pages (website)

The Pages project already builds from GitHub (`npm run build`, output `dist`). In Pages →
Settings:

- **Bindings → Service binding**: name `API`, service `sura-backend`. (Or a variable
  `API_ORIGIN` = the Worker address, if bindings aren't available.)
- Redeploy. `https://<site>/api/health` should now answer through the website.
- If you add a custom domain later, add it to `APP_ORIGINS` in `sura-backend/wrangler.jsonc` and
  deploy the Worker again.

### 4. First login

1. Open `https://<site>/setup`, enter the `SETUP_TOKEN`, pick a username and password. That's the
   owner (superadmin) account.
2. Remove the token so setup can never run again: `npx wrangler secret delete SETUP_TOKEN`.
3. In the app: Website content → Contact & settings (contacts, About story), Team → invite your
   friend as admin.

## Everyday commands

| Where | Command | What |
| --- | --- | --- |
| backend | `npm run dev` | local API with auto-restart |
| backend | `npm run check` | types + API tests |
| backend | `npm run db:migrate` | apply new migrations to `DATABASE_URL` (live!) |
| backend | `npm run deploy` | deploy the Worker |
| backend | `npm run account -- --role admin --email x@y.z --name "Name" --password "…"` | make an account directly |
| frontend | `npm run dev` | local website |
| frontend | `npm run check` | lint + types + build |
| frontend | `npm run test:e2e` | browser tests (starts its own API and DB) |

## Where secrets live

| Secret | Local | Live |
| --- | --- | --- |
| `DATABASE_URL` | `sura-backend/.env` | Worker secret |
| `VAULT_KEY` | `sura-backend/.env` | Worker secret (same value!) |
| `SETUP_TOKEN` | `sura-backend/.env` | Worker secret, delete after first setup |
| Supabase publishable / secret keys | `sura-backend/.env` | not needed yet (for Storage later) |

If a secret leaks: change it in Supabase/Cloudflare, update `.env`, redeploy. Changing
`VAULT_KEY` makes saved vault logins unreadable, so only change it if it leaked.

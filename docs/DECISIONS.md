# Decisions

Newest first. One entry per real decision: what, why, and what it rules out. Don't rewrite old
entries; add a new one that replaces them.

## 2026-12-09 · One decorative color: orange dots behind the home hero

The owners asked for a moving dot background on the home page in a color that shows in both
themes. Until now color was only for status and template previews. The dots get their own token
(`--dots`, orange) and it is used for nothing else. Buttons, links and text stay grey and white.

## 2026-12-01 · Full rebuild: real accounts, portal and template store (v1.0)

The owners asked for the real thing: separate public pages, a template store, client accounts,
a team/admin side with CRM, chat, tasks and project channels, and an owner account that sees
everything. Replaces the earlier one-page site, browser-only planner and "no backend yet" stance.

- Roles: superadmin > admin > employee > client. Admins invite employees; only the superadmin
  invites admins or changes roles. Employees only see projects they're added to.
- Inquiries need an account (the inquiry form creates it in the same step). Reason: every
  inquiry gets a chat and a page to follow. People who sign up without an inquiry get a home
  with clear next steps and a "message the team" chat, so it's never empty. A quick question
  without an account is still possible (team replies by email).
- Every project gets two chats: one with the client, one team-only.
- Credentials vault: AES-GCM with `VAULT_KEY`, every reveal written to the activity log.
- Chat uses polling (3s in an open chat, 20s for badges), not websockets. Free and simple; good
  enough for a small team. Revisit with Durable Objects if it ever feels slow.
- Reviews only from clients on a real project, shown after an admin approves them.
- No email, payments or uploads yet. Resets and invites are copyable one-time links.

## 2026-12-01 · Database is Supabase (Postgres)

The owners chose Supabase and gave the project keys. The API connects with a normal Postgres
connection string (postgres.js), not supabase-js, so all queries stay plain SQL in one place.
Every table has Row Level Security on with no policies, and the `anon`/`authenticated` roles
have no grants, so the public key can't read anything. Tests and offline work use PGlite (real
Postgres in Node). D1 was tried first in the same session and dropped.

## 2026-12-01 · Same-origin API through a Pages Function

The website calls `/api/*` on its own address. A Pages Function forwards to the Worker (service
binding preferred). Keeps the session cookie first-party and HttpOnly, no CORS.

## 2026-12-01 · Templates are drawn, not screenshotted

Template previews render from `layout + palette + font` in the database. Admins make a new
template by picking those, and every card, detail page and editor updates live. No image hosting
needed. A real demo link can be added per template.

## 2026-12-01 · No AI attribution, human-sounding writing

The owners don't want AI listed as a contributor anywhere (commits, PRs, site, docs) and don't
want the site to read as AI-written. See house rules in `CLAUDE.md` and the `sura-writing` skill.

## 2026-11-17 · Hosting on Cloudflare (still true)

Pages for the website, Workers for the API. Free tier.

## 2026-11-17 · Two repositories (still true)

`sura-frontend` and `sura-backend` stay separate. The parent folder is not a Git repo. The
brain lives in the frontend repo so it travels with the code.

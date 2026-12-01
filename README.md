# Sura

The Sura website: public pages, a template store, and the signed-in area where clients follow
their project and the team runs the work. React + TypeScript + Vite, plain CSS, hosted on
Cloudflare Pages. The API is [sura-backend](https://github.com/romswel/sura-backend).

## Run it

```
npm ci
npm run dev        # http://127.0.0.1:5173 (start the API first: see sura-backend)
```

Full local + live setup: [docs/SETUP.md](docs/SETUP.md).

## What's in it

- **Public:** home, template store (search, filters, live previews on desktop/tablet/phone),
  what we do, about, reviews, FAQ, contact (project inquiry or quick question), updates.
- **Clients:** projects with progress, chat, scope requests, design notes, preview, approvals,
  files, an encrypted logins vault and quotes. Inquiries with their own chat.
- **Team:** inquiry pipeline, clients, projects, task board, team chat, my tasks.
- **Admins:** template editor, website content, team invites.
- **Owner:** overview stats, accounts, activity log.

## Checks

```
npm run check      # lint, types, build
npm run test:e2e   # browser tests (needs ../sura-backend checked out)
```

## For contributors (people and coding agents)

Start with [CLAUDE.md](CLAUDE.md), then [docs/PROJECT_MEMORY.md](docs/PROJECT_MEMORY.md).

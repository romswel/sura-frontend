# Sura: project brain

Sura is a small web studio run by two friends. We build websites for businesses that aren't
online yet (or are stuck on a store builder). This repo is the whole website: the public site,
the template store, and the signed-in area where clients follow their project and the team runs
the work. The API is the sibling repo `../sura-backend`.

Read this file first. Then, depending on the task:

- `docs/PROJECT_MEMORY.md`: what exists right now, what's live, what's still open.
- `docs/DECISIONS.md`: why things are the way they are. Add to it when a real decision is made.
- `docs/DESIGN.md`: the look, tokens, components and page patterns. Reuse, don't reinvent.
- `docs/SETUP.md`: running it locally and putting it live (Supabase + Cloudflare).
- `docs/LOG.md`: short dated notes of what was done. Newest on top.
- Skills in `.claude/skills/`: `sura` (everyday routine), `sura-feature` (how to add a full-stack
  feature, with code recipes), `sura-design`, `sura-writing`, `sura-release`.

## House rules

1. **No AI credit anywhere.** Never add `Co-Authored-By`, "Generated with", or any AI/assistant
   attribution to commits, PRs, code comments, docs or the website. The owners are the authors.
2. **Write like a person.** Plain words, short sentences, no hype. See the `sura-writing` skill.
   This applies to UI text, docs, commit messages and Updates posts.
3. **Never invent facts.** No fake clients, reviews, numbers, team members, prices or contact
   details. Contacts are blank until the owners fill them in from Website content → Contact.
4. **Secrets stay out of Git.** Supabase keys, `DATABASE_URL`, `VAULT_KEY`, `SETUP_TOKEN` live in
   `../sura-backend/.env` (local) and Cloudflare secrets (live). Never in docs, memory or chat logs.
5. **The server decides who sees what.** Every private read/write checks the role and membership
   in the API. Hiding a button is never security.
6. **Save what repeats.** When you solve something that will come up again (a pattern, a gotcha,
   a design rule, a command), add it to the matching skill or doc before you finish. The brain
   should get better every session.
7. **Keep `docs/PROJECT_MEMORY.md` true.** Replace stale lines, don't stack contradictions.
8. **Every user-visible release gets an Updates post** (Website content → Updates page), written
   for business owners, not developers.

## Layout

| Path | What |
| --- | --- |
| `src/site/` | Public pages: Home, Templates (store), TemplateDetail, Services ("What we do"), About, Reviews, Faq, Contact (+ InquiryWizard), Updates, Auth (login/register/reset/setup), Misc (privacy, 404, RichText) |
| `src/app/` | Signed-in area at `/app`, lazy loaded. `Portal.tsx` = shell, nav per role, badges, routes |
| `src/ui/` | Shared pieces: `bits.tsx` (fields, pills, tabs, empty/loading, avatar…), `Dialog`, `feedback` (toast + confirm), `Icon`, `Brand`, `TemplatePreview` |
| `src/lib/` | `api.ts` (fetch wrapper), `auth.tsx`, `hooks.ts` (useLoad, useDraft, useInterval…), `types.ts` (mirrors backend shapes), `format.ts`, `theme.ts` |
| `src/styles/` | `tokens.css` (all colors), `base.css`, `ui.css`, `site.css`, `preview.css`, `app.css`, `chat.css` |
| `functions/api/[[path]].ts` | Cloudflare Pages Function that forwards `/api/*` to the API Worker |
| `tests/site.spec.ts` | Playwright journeys against a throwaway API + production build |

## Roles

`superadmin` (owner, sees everything, Overview/Accounts/Activity log) > `admin` (templates,
website content, team, all projects) > `employee` (inquiries, clients, only projects they're on,
tasks) > `client` (their inquiries, projects, chats, saved templates). Nav and pages per role are
in `src/app/Portal.tsx`; the real checks are in the API.

## Commands

```
npm run dev        # http://127.0.0.1:5173, needs the API running (cd ../sura-backend && npm run dev)
npm run check      # eslint + typecheck + production build
npm run test:e2e   # starts its own API (in-memory DB) + preview build, runs Playwright
npm run format     # prettier
```

Local practice logins after `cd ../sura-backend && npm run demo`: `owner`, `admin@example.test`,
`employee@example.test`, `client@example.test`, password `practice-only-123`. Local only.

## Things that bite

- The template previews are real mini websites drawn from `layout + palette + font`. Sizes use
  container units (`--u` in `preview.css`); anything with `container-type: inline-size` has zero
  width on its own, so give its parent a width (`.device { width: 100% }`).
- Don't wrap a `TemplatePreview` directly in a `display: grid` box that sits inside other grids
  (`.stack`, `.field`). The browser re-measures every preview on each form change and the page
  freezes for seconds (the inquiry form's template picker did this). Use a flex column, and time
  a click on the page if you add previews next to form fields.
- Thumbnails must not contain real `<button>`s (they sit inside links). `TemplatePreview` renders
  spans unless `interactive` is set.
- Don't nest `<Link>` inside `<Link>` (`Brand` is already a link).
- Chat polls `?since=<rev>` every 3s and merges by message id; the server looks back a few revs on
  purpose. Badges come from one `/api/pulse` call every 20s.
- `vite preview` must bind `127.0.0.1` on Windows or Playwright waits forever.
- This repo has no wrangler. Run Cloudflare commands from `../sura-backend` (`npx wrangler …`),
  with `CI=1` so nothing waits on a prompt.
- `wrangler.toml` here is the Pages config (build output + the `API` service binding to the
  `sura-backend` Worker). Pages reads it on every build.
- In a form, never let one button turn into another (e.g. "Next" → "Send") in the same spot
  without different `key`s. React reuses the element, flips `type` to "submit" mid-click, and
  the browser submits the form on that click. Give each a `key`, and have `onSubmit` ignore
  submits before the last step.
- Theme switches talk to each other through a `sura:theme` window event; a new switch must use
  `useTheme()` so it stays in sync.

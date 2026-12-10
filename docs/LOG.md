# Work log

Newest on top. 3–8 lines per entry: what changed, what was checked, what's still open.

## 2026-12-11 · Released v1.3

- Pushed sura-backend c54124c and sura-frontend 6f15eb8. Migrations 0003 and 0004 were already
  on Supabase (applied by a local dev API started with the live `DATABASE_URL`); checked tables
  and columns exist. Worker answered new routes 20/20; Pages served the new CSS; /api/health,
  home, templates, login and /app load. Updates post version-1-3 published.
- Before: backend 32/32 tests + Worker dry run; frontend lint/typecheck/build + 8/8 e2e (in a
  clean copy: the untracked src/pages, src/components, src/auth folders break tsc locally).
- Not done: signed-in check on the live site (a live-check account would notify the team).

## 2026-12-11 · Sidebar badges per account

- Inquiries tab: +N = open inquiries (new/talking/proposal) you haven't opened yet, per account
  (`inquiry_reads`, migration 0004; opening an inquiry marks it read for you only). Orange dot =
  any open inquiry. Messages: +N and dot = your unread chats (already per account).
- Badges show +1…+99 (capped). Icons-only sidebar shows the dot only. Sidebar is resizable and
  snaps to icons below 150px (`SideResizer.tsx`, saved in localStorage).
- Checked with two team accounts against a throwaway API: owner opens it → owner +1 gone, dot
  stays; teammate still +1. Pulse + driver tests pass.

## 2026-12-10 · Portal dashboard redesign, profile photo and nickname

- Home (team view): six stat tiles with a short hint each, then three columns: My tasks,
  Projects in progress, Recent inquiries + Activity. Empty states say what comes next.
- Sidebar: orange marks the page you're on and new counts; a profile chip at the bottom (admins
  go to Team → Edit your profile, others to Settings). Open inbox is the blue button.
- Team → Edit profile (your own card): add/change/remove a photo and set a nickname. The
  nickname replaces your first name in the greeting, sidebar and account menu.
- API: migration 0003 (users.nickname, users.avatar_at, user_avatars table),
  PUT/DELETE /api/auth/me/avatar, GET /api/auth/avatar/:id. New API test passes (32/32).
- Checked dark and light at 1344 wide against a throwaway API. Still open: Updates post at release.

## 2026-12-09 · Released v1.2

- Pushed e5ef931 (scroll reveals + watermark). Pages build is live: new CSS served,
  /api/health ok. Updates post "A bit of movement as you scroll" (version-1-2) published from
  ../sura-backend/updates/2026-12-09-v1.2.json. Full check + 8 e2e tests passed first.

## 2026-12-09 · Drifting "sura" watermark behind public pages

- `src/site/Watermark.tsx` wraps content with faint slanted "sura" rows that drift from bottom
  left to top right (one 140s loop). Used on Templates, What we do, Contact, About and
  Reviews. Not on Home (tried it, taken off), FAQ, Updates, auth or the portal.
- The text layer is `position: fixed` and one screen big; `clip-path: inset(0)` on the wrapper
  clips it to the wrapped area, so long pages cost nothing extra. Colors are `--line` /
  `--line-2` at 70%, so it follows the theme.
- Checked Home and Contact in Chromium at 1340 wide, dark and light: no console errors.

## 2026-12-09 · Section heads, steps and compare reveal on first scroll

- New `useSeen()` in `lib/hooks.ts`: true the first time an element is in view. Pair it with an
  `on` class and keep the hidden state and timing in CSS (`site.css`, "First-view reveals").
- Every `SectionHead` fades up. Home steps fade in one by one.
- Compare: both columns fade in, then line by line the store-builder point is struck out and
  the matching Sura point gets its check and turns bold. The strike is a background line so it
  draws left to right.
- Made it slower and higher contrast: store-builder points start bright, a 2px line in the
  text's color draws through over 1.1s, then they dim. Sura points start dim and go bright and
  bold as the check pops in. 1.6s per line, about 7s in all.
- Reduced motion now also zeroes transition/animation delays (base.css), so staged reveals land
  at once. Checked the compare sequence in Chromium at 1340 wide, dark theme.

## 2026-12-09 · Perks reveal on first scroll

- Home perks (`src/site/Perks.tsx`): the first time the row scrolls into view, the boxes rise
  in one by one, then each title and text types out with a blinking caret. Runs once.
- The full text is laid out from the start (untyped part is `visibility: hidden`), so nothing
  jumps. Screen readers get the whole text. Reduced motion shows everything at once.
- Dividers moved from the grid background to a shadow on each box, so hidden boxes leave no
  grey gap. Typecheck and lint pass for these files; not yet checked in a browser.

## 2026-12-09 · Softer dots under the mouse, hero cards fan out on hover

- Dots: the sharp rings are gone. The mouse now leaves one slow, rounded ring that fades as it
  spreads, and a wide low swell glides after the pointer. Less brightening, fewer rings.
- Hero card stack: hovering it moves and tilts the two back cards outward so more of each shows.
  Only on devices with a real pointer. Clicking a back card still brings it to the front.
- Checked at 1440 (light) and 1000 (dark): cards stay inside the page, no sideways scroll, no
  console errors. Lint and `vite build` pass.

## 2026-12-09 · Moving dots behind the home hero

- New `src/site/DotField.tsx`: a canvas of dots seen at an angle. They drift forward on slow
  waves, and moving the mouse over the hero sends rings out across them. Replaces the faint
  grid lines that were there (`.hero-grid-bg` and `--grid-line` are gone).
- New token `--dots`: orange, a brighter one for dark and a deeper one for light. This is the
  first color on the site that isn't a status or a template preview; noted in `DESIGN.md`.
- Stops drawing when the hero is scrolled away. One still frame for people who ask for less
  motion. No mouse effect on touch screens.
- Checked at 1440 (dark, light) and 390: 60 frames a second, text stays readable, no console
  errors. Not checked: Firefox, Safari, slow laptops and real phones.

## 2026-12-09 · Checkbox design, theme switch animation, slow form step fixed

- Checkboxes in `CheckGrid` are our own now: rounded box that fills in, tick pops in, the whole
  cell lights up when ticked. Works by mouse, label click and keyboard.
- Switching theme (header button or footer switch) spreads the new colors out in a circle from
  the button. Uses the browser's view transitions; plain switch in browsers without it and for
  people who ask for less motion. Code in `src/lib/theme.ts`, CSS in `base.css`.
- Found while testing: on the Website step every tick or dropdown change took 4 to 5 seconds to
  show. Cause: `.wizard-tpl` was a grid around each template preview, so the browser laid out all
  nine previews again on any change. Now a flex column; a tick takes about 0.1s. Gotcha added to
  `CLAUDE.md`.
- Checked in the browser at 1440, dark and light. Lint on changed files and `vite build` pass.
  Not checked: Firefox and Safari, phone width for these two changes, `npm run test:e2e`.

## 2026-12-09 · Inquiry form: Business, Website and Look steps reworked

- Business: "Type of business" shows grey "Pick one" text instead of a "Pick one" option.
  Picking "Other" lets people type in the same box. What they type is sent as the business type.
- Website: heading is now "Plan your website". The website type is one dropdown ("Something
  else" lets people type). Pages ("Website contents") and Features are checkboxes in the same
  four columns, two on phones. All 10 pages are kept, so contents takes three rows, not two.
- Look: added the "Professional" style; two labels renamed.
- New shared pieces in `src/ui/bits.tsx`: `SelectOrType` and `CheckGrid`. No API change.
- Checked in the browser at 1440 (dark, light) and 390: each step, typing in both dropdowns,
  ticking and adding a page, the summary. Lint on changed files and `vite build` pass.
- Not run: `npm run test:e2e` (its build step fails on the untracked folders noted below). The
  look of the open dropdown list wasn't captured in screenshots.

## 2026-12-09 · Header buttons centred, rocket on "Start a project"

- The labels on "Sign in" and "Start a project" in the public header sat too high in the pill.
  Cause: `.hide-sm { display: inline }` in `site.css` beat `.btn`'s `inline-flex`. Removed the
  base rule; `.hide-sm` now only hides things under 720px.
- New `rocket` icon in `src/ui/Icon.tsx`, shown before "Start a project" in the header.
- Checked in the browser at 1440 (dark and light) and 390: label and icon sit on the button's
  middle line, buttons still hidden on phones. Lint on the changed files and `vite build` pass.
- Open: `npm run check` fails on typecheck because of untracked folders that aren't part of the
  app (`src/pages`, `src/components`, `src/auth`, `src/lib/supabase.ts` and others). Not touched.

## 2026-12-01 · Fixes found on the live site (v1.0.1)

- Live browser check found two bugs the local tests missed:
  1. Opening a chat's details returned 500 on Supabase: list parameters cast `?::jsonb` were
     JSON-encoded twice by postgres.js. Fixed in `IN_LIST`/`IN_IDS` (cast through text).
  2. Clicking Next on the Budget step submitted the inquiry form (React reused the button and
     flipped it to type=submit). Showed "Name is required" early; a signed-in client's inquiry
     would have been sent without the review step. Fixed with keys + last-step-only submit.
- New `test/driver.test.ts` (API through postgres.js over a socket) reproduced bug 1 before the
  fix; the e2e inquiry test now fails without fix 2. Both pass now.
- Deployed and pushed; production browser run (public pages, real sign-up through the wizard,
  chat, account pages) had no failed requests or console errors. Test data removed. Posted
  "Small fixes after launch" (v1.0.1).

## 2026-12-01 · v1.0 released

- Review before release fixed: clients no longer get team emails in a project's People list;
  reviews only after launch (server-side); theme switches stay in sync; the guest inquiry draft
  is removed after sign-up; bell menu fits 320px phones; cross-spawn advisory fixed (dev dep).
- Worker deployed with secrets; Pages `wrangler.toml` adds the `API` service binding.
- Live checks passed on the Worker (health, DB, sign-up, repeated sign-in, signed-in calls).
- Updates post "Version 1.0: the new Sura" published with `npm run post-update`.
- Both repos pushed to main.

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

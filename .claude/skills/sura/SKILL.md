---
name: sura
description: The everyday Sura work routine. Use for any Sura task (fix, build, change, check, explain) so every request goes investigate → build → verify → update the brain → report. Also use when the user types /sura.
argument-hint: <what to fix, build or check>  [add "ship" to release when done]
---

# Sura task routine

**Task:** $ARGUMENTS

If the task is empty, ask what they want done and stop.

## 1. Get oriented

- Read `sura-frontend/CLAUDE.md` (house rules) and `docs/PROJECT_MEMORY.md` if you haven't this
  session. Backend work: also `sura-backend/CLAUDE.md`.
- `git status --short` in both repos. Leave changes you didn't make alone.
- Say the task back in one plain sentence.

## 2. Investigate first

- Open the real files: page in `src/site` or `src/app`, the API route in
  `sura-backend/src/routes`, the table in `migrations/`.
- Bug: find the cause and say it in one sentence before changing anything. Reproduce it if you
  can (test, `npm run dev`, curl).
- Feature: check what exists in `src/ui`, `src/lib`, `lib/guard.ts` and reuse it. Load
  `sura-feature` for anything touching API + website, `sura-design` for anything visual,
  `sura-writing` for any words a person will read.

## 3. Build

- Small, focused changes in the existing style. Full stack when needed: migration → route with
  validation + permission check → `types.ts` → page with loading / empty / error states.
- No fake data shown as real. No buttons that don't work.
- Both themes, phone to wide screen, keyboard access.

## 4. Check (run it, don't assume)

- Backend changed: `cd sura-backend && npm run check`. Add a test for new behavior or the bug.
- Frontend changed: `cd sura-frontend && npm run check`, then `npm run test:e2e` if a journey
  changed. Add/adjust a Playwright test for new journeys.
- Visual change: look at it at 1440 and 390 wide, dark and light (a quick Playwright screenshot
  script is fine).
- Failing? Fix and rerun. Can't fix? Say so with the error.

## 5. Ship only if asked

"ship", "push", "deploy", "live" in the task → load `sura-release`. Otherwise don't commit, push,
deploy or touch the live database.

## 6. Grow the brain (every time)

- `docs/LOG.md`: 3–8 line entry on top.
- `docs/PROJECT_MEMORY.md`: replace anything that's no longer true.
- Real decision made? Add it to `docs/DECISIONS.md`.
- Did you work out something that will come up again (a pattern, a gotcha, a command, a design
  rule)? Put it in the skill or doc where the next person will look: recipes in
  `sura-feature`, look in `sura-design` / `DESIGN.md`, words in `sura-writing`, gotchas in
  `CLAUDE.md`. Edit skills in `sura-frontend/.claude/skills/` then run
  `node sura-frontend/scripts/sync-skills.mjs` so the workspace copy matches.
- New lasting preference from the user → save it to the assistant's memory too.

## 7. Report (short, plain)

1. **Done:** what changed, with file links.
2. **Cause** (bugs only): one sentence.
3. **Checked / not checked:** exactly what ran and passed; what wasn't verified.
4. **Needs you:** anything only the owners can do.
5. **Next:** one suggestion.

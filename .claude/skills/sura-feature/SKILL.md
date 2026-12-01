---
name: sura-feature
description: How to add or change a Sura feature end to end (database migration, API route, permissions, frontend types, page, tests), with copy-paste recipes that match the code. Use for any work that touches sura-backend and sura-frontend together, or any new page, table, route or form.
---

# Adding a feature to Sura

The order is always: **table → route → test → type → page → e2e → brain**.

## 1. Database (sura-backend/migrations)

- New file, next number: `0003_short_name.sql`. Never edit a migration that already ran live.
- Postgres. Ids `TEXT PRIMARY KEY` (made with `newId()`), times `BIGINT` unix ms, lists/objects as
  `TEXT` JSON, flags `INTEGER 0/1`, foreign keys with an `ON DELETE` rule (CASCADE for owned
  rows, SET NULL for "who did it" columns). Add indexes for the columns you filter on.
- End every migration that creates tables with the lock-down (RLS on, no grants):

```sql
ALTER TABLE public.my_table ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON public.my_table FROM anon, authenticated';
  END IF;
END $$;
```

- Apply locally by restarting `npm run dev` (it migrates the practice DB). Live:
  `npm run db:migrate` (only when shipping).

## 2. API route (sura-backend/src/routes)

```ts
import { needUser, needRole } from '../lib/session.ts'
import { projectAccess, projectStaffAccess, audit, notify, logActivity } from '../lib/guard.ts'
import { readBody, notFound, badRequest, forbidden } from '../lib/http.ts'
import { req, opt, oneOf, int, url, date, list } from '../lib/validate.ts'
import { all, one, run, now, newId } from '../lib/db.ts'

projects.post('/:id/things', async (c) => {
  const user = needUser(c)                                    // 401 if signed out
  const db = c.get('db')
  const { project, staff } = await projectAccess(db, user, c.req.param('id')) // 404 if not theirs
  const body = await readBody(c)                              // JSON only, size-capped
  const title = req(body.title, 'title', 'Title', { max: 120 }) // 400 names the field
  await run(db, 'INSERT INTO things (id, project_id, title, created_at) VALUES (?, ?, ?, ?)',
    newId(), project.id, title, now())
  await logActivity(db, project.id, user.id, 'thing', `${user.name} added ${title}`, staff ? 'team' : 'client')
  return c.json({ ok: true }, 201)
})
```

Rules:

- Every private route starts with `needUser` / `needRole(c, 'employee'|'admin'|'superadmin')`
  and, for project data, `projectAccess` (anyone on it) or `projectStaffAccess` (team only).
  Not allowed = `notFound` (don't reveal it exists), wrong role on a known page = `forbidden`.
- SQL: `?` in order, or `?1 ?2` numbered (don't mix). Cast params Postgres can't type:
  `?1::text IS NULL`. Lists: `id IN ${IN_LIST}` with `JSON.stringify(ids)` (`IN_IDS` for numbers).
  Never write `?::jsonb` yourself (see sura-backend/CLAUDE.md, "Things that bite").
  `ILIKE` for search. Upserts: `ON CONFLICT ... DO UPDATE/NOTHING`.
- Shape rows for the browser in `lib/shape.ts` (camelCase), mirror in frontend `src/lib/types.ts`.
- Sensitive actions → `audit(c, 'thing.deleted', { type: 'thing', id })`. Things people should
  hear about → `notify(db, userIds, { kind, title, link })` (skip the actor with the 4th arg).
- Abuse-prone public routes → `await limit(c, 'name', max, windowMs)`.
- New router? Mount it in `src/app.ts`.

## 3. API test (sura-backend/test)

```ts
import { setup } from './helpers.ts'
test('client can add a thing to their own project only', async () => {
  const { as } = await setup()
  const admin = await as('admin'); const client = await as('client'); const other = await as('client')
  const { id } = (await admin.post('/api/projects', { name: 'P', clientId: client.id })).body
  assert.equal((await client.post(`/api/projects/${id}/things`, { title: 'X' })).status, 201)
  assert.equal((await other.post(`/api/projects/${id}/things`, { title: 'X' })).status, 404)
})
```

Always test the permission wall, not just the happy path. If the route uses new SQL shapes
(lists, JSON, transactions, many queries at once), also call it from `test/driver.test.ts`,
which goes through the production driver. `npm run check`.

## 4. Frontend

- Type in `src/lib/types.ts`.
- Load: `const state = useLoad<{ things: Thing[] }>('/projects/' + id)` then
  `<Loaded state={state}>{(d) => ...}</Loaded>`. After a change: `state.reload()`.
- Write: `await post('/path', body)` inside try/catch; `toast('Saved')` /
  `toast(errorText(err), 'bad')`. Field errors: `err instanceof ApiError && err.field`.
- Anything destructive: `if (!(await confirm({ title, confirm: 'Delete', danger: true }))) return`.
- Long typing (messages, notes, posts): `useDraft('key.' + id, '')`, call `draft.clear()` on send.
- Forms in a `Dialog` with Cancel + primary action in `footer`. Multi-step forms: separate
  `key`s on the Next and Send buttons (see "Things that bite" in CLAUDE.md). Empty lists use `Empty` with the
  next step.
- New portal page: add the route in `src/app/Portal.tsx` (wrap with `<Need role="…">`), a nav item
  in `navFor()`, and an entry in `CommandPalette.tsx`.
- New project tab: add to the `tabs` array in `src/app/Project.tsx` (`staffOnly` for team-only)
  and a component in `ProjectTabs.tsx` taking `{ b, reload }`.

## 5. Browser test (sura-frontend/tests/site.spec.ts)

Add a journey when people will click through something new. Use roles/labels
(`getByRole('button', { name: 'Save' })`), not CSS classes. `npm run test:e2e`.

## 6. Brain

LOG entry, PROJECT_MEMORY update, and if you made a new reusable pattern, add a recipe here.

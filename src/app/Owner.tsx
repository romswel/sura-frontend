import { useState } from 'react'
import { del, get, patch, post, errorText } from '../lib/api'
import { useLoad, useTitle } from '../lib/hooks'
import { ago, dateTime, money, ROLE_LABEL } from '../lib/format'
import type { Role } from '../lib/types'
import { Avatar, CopyButton, Empty, Loaded, PageHead, Segmented, STATUS_LABEL } from '../ui/bits'
import { Dialog } from '../ui/Dialog'
import { Icon } from '../ui/Icon'
import { useFeedback } from '../ui/feedback'

interface Stats {
  users: Record<string, number>
  inquiries: Record<string, number>
  projects: Record<string, number>
  totals: Record<string, number | null>
  winRate: number | null
  money: Record<string, { quoted: number; accepted: number; paid: number }>
  weekly: { start: number; signups: number[]; inquiries: number[]; messages: number[] }
  topTemplates: { name: string; saves: number }[]
}

/** 12 weekly bars, drawn with plain divs. */
function Bars({ values, label }: { values: number[]; label: string }) {
  const max = Math.max(1, ...values)
  const total = values.reduce((a, b) => a + b, 0)
  return (
    <figure className="bars">
      <figcaption>
        <span>{label}</span>
        <strong>{total}</strong>
      </figcaption>
      <div
        className="bars-row"
        role="img"
        aria-label={`${label} per week for the last 12 weeks: ${values.join(', ')}`}
      >
        {values.map((v, i) => (
          <span
            key={i}
            style={{ height: `${Math.max(4, (v / max) * 100)}%` }}
            className={i === values.length - 1 ? 'now' : ''}
            title={`${v}`}
          />
        ))}
      </div>
      <div className="bars-axis faint">
        <span>12 weeks ago</span>
        <span>this week</span>
      </div>
    </figure>
  )
}

function Split({
  data,
  order,
  label,
}: {
  data: Record<string, number>
  order: string[]
  label: string
}) {
  const total = order.reduce((s, k) => s + (data[k] ?? 0), 0)
  return (
    <section className="card card-pad stack-sm">
      <div className="row-between">
        <h2 className="card-title">{label}</h2>
        <span className="faint">{total}</span>
      </div>
      <div className="split-bar">
        {order.map((k) =>
          data[k] ? (
            <span
              key={k}
              className={`split-${k}`}
              style={{ flex: data[k] }}
              title={`${STATUS_LABEL[k] ?? k}: ${data[k]}`}
            />
          ) : null,
        )}
      </div>
      <ul className="split-legend">
        {order.map((k) => (
          <li key={k}>
            <span className={`legend-dot split-${k}`} />
            {STATUS_LABEL[k] ?? ROLE_LABEL[k as Role] ?? k}
            <strong>{data[k] ?? 0}</strong>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function Overview() {
  useTitle('Overview')
  const state = useLoad<Stats>('/super/stats')
  return (
    <div className="app-page">
      <PageHead title="Overview">All of Sura in one place. Only you can see this.</PageHead>
      <Loaded state={state}>
        {(s) => {
          const t = s.totals
          return (
            <div className="stack-lg">
              <div className="tiles">
                <div className="tile card">
                  <span className="tile-value">
                    {(s.users.client ?? 0) +
                      (s.users.employee ?? 0) +
                      (s.users.admin ?? 0) +
                      (s.users.superadmin ?? 0)}
                  </span>
                  <span className="tile-label">Accounts</span>
                </div>
                <div className="tile card">
                  <span className="tile-value">{t.active_7d ?? 0}</span>
                  <span className="tile-label">Active this week</span>
                </div>
                <div className="tile card">
                  <span className="tile-value">{t.inquiries_30d ?? 0}</span>
                  <span className="tile-label">Inquiries, 30 days</span>
                </div>
                <div className="tile card">
                  <span className="tile-value">{s.winRate === null ? '—' : `${s.winRate}%`}</span>
                  <span className="tile-label">Inquiries won</span>
                </div>
                <div className="tile card">
                  <span className="tile-value">{t.tasks_open ?? 0}</span>
                  <span className="tile-label">Open tasks</span>
                </div>
                <div className="tile card">
                  <span className="tile-value">{t.rating_avg ?? '—'}</span>
                  <span className="tile-label">Average rating</span>
                </div>
              </div>

              <section className="card card-pad">
                <div className="bars-grid">
                  <Bars values={s.weekly.signups} label="New accounts" />
                  <Bars values={s.weekly.inquiries} label="Inquiries" />
                  <Bars values={s.weekly.messages} label="Chat messages" />
                </div>
              </section>

              <div className="split-grid">
                <Split
                  label="Inquiry pipeline"
                  data={s.inquiries}
                  order={['new', 'talking', 'proposal', 'won', 'lost', 'archived']}
                />
                <Split
                  label="Projects"
                  data={s.projects}
                  order={[
                    'planning',
                    'design',
                    'building',
                    'review',
                    'launched',
                    'on_hold',
                    'cancelled',
                  ]}
                />
                <Split
                  label="Accounts"
                  data={s.users}
                  order={['client', 'employee', 'admin', 'superadmin']}
                />
              </div>

              <div className="split-grid">
                <section className="card card-pad stack-sm">
                  <h2 className="card-title">Money</h2>
                  {Object.keys(s.money).length ? (
                    Object.entries(s.money).map(([cur, m]) => (
                      <dl key={cur} className="facts">
                        <div>
                          <dt>Quoted</dt>
                          <dd>{money(m.quoted, cur)}</dd>
                        </div>
                        <div>
                          <dt>Accepted</dt>
                          <dd>{money(m.accepted, cur)}</dd>
                        </div>
                        <div>
                          <dt>Paid</dt>
                          <dd>
                            <strong>{money(m.paid, cur)}</strong>
                          </dd>
                        </div>
                      </dl>
                    ))
                  ) : (
                    <p className="faint">No quotes sent yet.</p>
                  )}
                </section>
                <section className="card card-pad stack-sm">
                  <h2 className="card-title">Most saved templates</h2>
                  <ol className="rank">
                    {s.topTemplates.map((x) => (
                      <li key={x.name}>
                        <span>{x.name}</span>
                        <strong>{x.saves}</strong>
                      </li>
                    ))}
                  </ol>
                </section>
                <section className="card card-pad stack-sm">
                  <h2 className="card-title">Waiting on you</h2>
                  <dl className="facts">
                    <div>
                      <dt>Reviews to approve</dt>
                      <dd>{t.reviews_pending ?? 0}</dd>
                    </div>
                    <div>
                      <dt>Tasks done, 30 days</dt>
                      <dd>{t.tasks_done_30d ?? 0}</dd>
                    </div>
                    <div>
                      <dt>Messages, 7 days</dt>
                      <dd>{t.messages_7d ?? 0}</dd>
                    </div>
                  </dl>
                </section>
              </div>
            </div>
          )
        }}
      </Loaded>
    </div>
  )
}

interface Account {
  id: string
  name: string
  email: string | null
  username: string | null
  role: Role
  status: 'active' | 'suspended'
  company: string | null
  tone: number
  createdAt: number
  lastSeenAt: number | null
  sessions: number
}

export function Accounts() {
  useTitle('Accounts')
  const { toast, confirm } = useFeedback()
  const [q, setQ] = useState('')
  const [role, setRole] = useState<'all' | Role>('all')
  const state = useLoad<{ accounts: Account[] }>(
    `/super/accounts?q=${encodeURIComponent(q)}${role !== 'all' ? `&role=${role}` : ''}`,
  )
  const [open, setOpen] = useState<Account | null>(null)
  const [reset, setReset] = useState<string | null>(null)

  const act = async (fn: () => Promise<unknown>, msg: string) => {
    try {
      await fn()
      state.reload()
      toast(msg)
      setOpen(null)
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }

  return (
    <div className="app-page">
      <PageHead title="Accounts">
        Every login on Sura. Change roles, pause accounts, or sign people out.
      </PageHead>
      <div className="toolbar">
        <div className="search grow">
          <Icon name="search" size={16} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, email, username or business"
            aria-label="Search accounts"
          />
        </div>
        <Segmented
          label="Role"
          value={role}
          onChange={setRole}
          options={[
            { value: 'all', label: 'All' },
            { value: 'client', label: 'Clients' },
            { value: 'employee', label: 'Team' },
            { value: 'admin', label: 'Admins' },
          ]}
        />
      </div>
      <Loaded state={state}>
        {({ accounts }) =>
          accounts.length ? (
            <div className="card table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Account</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th>Last seen</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.map((a) => (
                    <tr key={a.id} className="clickable" onClick={() => setOpen(a)}>
                      <td>
                        <div className="row" style={{ flexWrap: 'nowrap' }}>
                          <Avatar name={a.name} tone={a.tone} size={30} />
                          <div>
                            <div className="list-title">{a.name}</div>
                            <div className="list-sub">{a.email ?? `@${a.username}`}</div>
                          </div>
                        </div>
                      </td>
                      <td>{ROLE_LABEL[a.role]}</td>
                      <td>
                        {a.status === 'active' ? (
                          <span className="faint">Active</span>
                        ) : (
                          <span className="pill pill-bad">Paused</span>
                        )}
                      </td>
                      <td className="faint nowrap">{ago(a.createdAt)}</td>
                      <td className="faint nowrap">{a.lastSeenAt ? ago(a.lastSeenAt) : 'Never'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="card">
              <Empty icon="users" title="No accounts match" />
            </div>
          )
        }
      </Loaded>
      <Dialog
        open={Boolean(open)}
        onClose={() => setOpen(null)}
        title={open?.name ?? ''}
        kicker={open ? ROLE_LABEL[open.role] : ''}
      >
        {open && (
          <div className="stack">
            <dl className="facts">
              <div>
                <dt>Sign in</dt>
                <dd className="break">{open.email ?? open.username}</dd>
              </div>
              {open.company && (
                <div>
                  <dt>Business</dt>
                  <dd>{open.company}</dd>
                </div>
              )}
              <div>
                <dt>Signed in on</dt>
                <dd>
                  {open.sessions} device{open.sessions === 1 ? '' : 's'}
                </dd>
              </div>
            </dl>
            <div className="field">
              <span className="label">Role</span>
              <div className="chips">
                {(['client', 'employee', 'admin', 'superadmin'] as Role[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={`chip ${open.role === r ? 'on' : ''}`}
                    onClick={async () => {
                      if (r === open.role) return
                      const ok = await confirm({
                        title: `Make ${open.name} ${ROLE_LABEL[r].toLowerCase()}?`,
                        body:
                          r === 'superadmin'
                            ? 'They will see and control everything, including you.'
                            : r === 'client'
                              ? 'They lose access to team chats and projects they were working on.'
                              : undefined,
                        confirm: 'Change role',
                        danger: r === 'superadmin',
                      })
                      if (ok)
                        await act(
                          () => patch(`/super/accounts/${open.id}`, { role: r }),
                          'Role changed',
                        )
                    }}
                  >
                    {ROLE_LABEL[r]}
                  </button>
                ))}
              </div>
            </div>
            <div className="row">
              <button
                type="button"
                className="btn"
                onClick={async () => {
                  if (
                    await confirm({
                      title: `Sign ${open.name} out everywhere?`,
                      confirm: 'Sign out',
                    })
                  )
                    await act(
                      () => post(`/super/accounts/${open.id}/sign-out`),
                      'Signed out everywhere',
                    )
                }}
              >
                <Icon name="logout" size={15} />
                Sign out everywhere
              </button>
              <button
                type="button"
                className="btn"
                onClick={async () => {
                  try {
                    const r = await post<{ path: string }>(`/admin/users/${open.id}/reset-link`)
                    setReset(`${location.origin}${r.path}`)
                  } catch (err) {
                    toast(errorText(err), 'bad')
                  }
                }}
              >
                <Icon name="key" size={15} />
                Reset link
              </button>
              <button
                type="button"
                className={`btn ${open.status === 'active' ? 'btn-danger' : ''}`}
                onClick={async () => {
                  const pausing = open.status === 'active'
                  if (
                    await confirm({
                      title: pausing ? `Pause ${open.name}?` : `Unpause ${open.name}?`,
                      body: pausing
                        ? 'They’re signed out and can’t sign in until you unpause them.'
                        : undefined,
                      confirm: pausing ? 'Pause' : 'Unpause',
                      danger: pausing,
                    })
                  )
                    await act(
                      () =>
                        patch(`/super/accounts/${open.id}`, {
                          status: pausing ? 'suspended' : 'active',
                        }),
                      pausing ? 'Account paused' : 'Account active again',
                    )
                }}
              >
                {open.status === 'active' ? 'Pause account' : 'Unpause'}
              </button>
            </div>
            {reset && (
              <div className="stack-sm">
                <code className="code-box break">{reset}</code>
                <CopyButton text={reset} label="Copy reset link" />
              </div>
            )}
            <hr />
            <button
              type="button"
              className="btn btn-danger"
              onClick={async () => {
                if (
                  await confirm({
                    title: `Delete ${open.name}’s account for good?`,
                    body: 'Their messages stay (shown as a former member). Projects stay. This can’t be undone.',
                    confirm: 'Delete account',
                    danger: true,
                  })
                )
                  await act(() => del(`/super/accounts/${open.id}`), 'Account deleted')
              }}
            >
              Delete account
            </button>
          </div>
        )}
      </Dialog>
    </div>
  )
}

interface Entry {
  id: number
  action: string
  actorName: string | null
  targetType: string | null
  targetId: string | null
  detail: Record<string, unknown> | null
  ip: string | null
  createdAt: number
}

const ACTION_WORDS: Record<string, string> = {
  'auth.login': 'signed in',
  'auth.register': 'created an account',
  'auth.register_invite': 'joined with an invite',
  'auth.password_changed': 'changed their password',
  'auth.password_reset': 'reset a password',
  'auth.reset_link_created': 'made a password reset link',
  'auth.setup_superadmin': 'created the owner account',
  'auth.signed_out_others': 'signed out other devices',
  'vault.revealed': 'opened a saved login',
  'vault.created': 'saved a login',
  'vault.updated': 'changed a saved login',
  'vault.deleted': 'deleted a saved login',
  'account.updated': 'changed an account',
  'account.deleted': 'deleted an account',
  'account.signed_out': 'signed someone out',
  'invite.created': 'made an invite',
  'invite.cancelled': 'cancelled an invite',
  'inquiry.converted': 'turned an inquiry into a project',
  'inquiry.deleted': 'deleted an inquiry',
  'project.created': 'made a project',
  'project.deleted': 'deleted a project',
  'template.created': 'added a template',
  'template.updated': 'edited a template',
  'template.deleted': 'deleted a template',
  'post.created': 'wrote an update post',
  'post.updated': 'edited an update post',
  'post.deleted': 'deleted an update post',
  'review.moderated': 'moderated a review',
  'review.deleted': 'deleted a review',
  'settings.updated': 'changed site settings',
  'quote.status': 'changed a quote',
}

export function AuditLog() {
  useTitle('Activity log')
  const [filter, setFilter] = useState('')
  const [extra, setExtra] = useState<Entry[]>([])
  const [more, setMore] = useState(true)
  const state = useLoad<{ entries: Entry[] }>(`/super/audit?action=${filter}`)
  const all = [...(state.data?.entries ?? []), ...extra]
  const loadMore = async () => {
    const last = all.at(-1)
    if (!last) return
    const r = await get<{ entries: Entry[] }>(`/super/audit?action=${filter}&before=${last.id}`)
    setExtra((e) => [...e, ...r.entries])
    setMore(r.entries.length === 100)
  }
  return (
    <div className="app-page">
      <PageHead title="Activity log">
        Sign-ins, account changes and every time a saved login is opened.
      </PageHead>
      <Segmented
        label="Show"
        value={filter}
        onChange={(v) => {
          setFilter(v)
          setExtra([])
          setMore(true)
        }}
        options={[
          { value: '', label: 'Everything' },
          { value: 'auth', label: 'Sign-ins' },
          { value: 'vault', label: 'Logins vault' },
          { value: 'account', label: 'Accounts' },
        ]}
      />
      <Loaded state={state}>
        {() =>
          all.length ? (
            <div className="card list audit">
              {all.map((e) => (
                <div key={e.id} className="list-item">
                  <div className="grow">
                    <div>
                      <strong>{e.actorName ?? 'Someone'}</strong>{' '}
                      {ACTION_WORDS[e.action] ?? e.action}
                      {e.detail && 'label' in e.detail ? (
                        <span className="muted"> “{String(e.detail.label)}”</span>
                      ) : null}
                      {e.detail && 'name' in e.detail ? (
                        <span className="muted"> “{String(e.detail.name)}”</span>
                      ) : null}
                      {e.detail && 'title' in e.detail ? (
                        <span className="muted"> “{String(e.detail.title)}”</span>
                      ) : null}
                    </div>
                    <div className="list-sub mono">
                      {e.action} · {e.ip}
                    </div>
                  </div>
                  <span className="faint nowrap">{dateTime(e.createdAt)}</span>
                </div>
              ))}
              {more && all.length >= 100 && (
                <button type="button" className="list-item center" onClick={loadMore}>
                  Load older
                </button>
              )}
            </div>
          ) : (
            <div className="card">
              <Empty icon="list" title="Nothing logged yet" />
            </div>
          )
        }
      </Loaded>
    </div>
  )
}

import { useState } from 'react'
import { atLeast, useAuth } from '../lib/auth'
import { del, patch, post, errorText } from '../lib/api'
import { useLoad, useTitle } from '../lib/hooks'
import { ago, dateShort, online, ROLE_LABEL } from '../lib/format'
import type { Role } from '../lib/types'
import { Avatar, CopyButton, Empty, Input, Loaded, PageHead, Select, TextArea } from '../ui/bits'
import { Dialog } from '../ui/Dialog'
import { Icon } from '../ui/Icon'
import { useFeedback } from '../ui/feedback'

interface Member {
  id: string
  name: string
  email: string | null
  username: string | null
  role: Role
  status: string
  title: string | null
  bio: string | null
  tone: number
  showOnSite: boolean
  siteOrder: number
  openTasks: number
  createdAt: number
  lastSeenAt: number | null
}
interface InviteRow {
  id: string
  role: Role
  email: string | null
  note: string | null
  project: string | null
  createdBy: string
  createdAt: number
  expiresAt: number
}

export function Team() {
  useTitle('Team')
  const { user } = useAuth()
  const { toast, confirm } = useFeedback()
  const state = useLoad<{ team: Member[]; invites: InviteRow[] }>('/admin/team')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inv, setInv] = useState({ role: 'employee', email: '', note: '', days: 7 })
  const [link, setLink] = useState<string | null>(null)
  const [editing, setEditing] = useState<Member | null>(null)
  const [f, setF] = useState({ title: '', bio: '', showOnSite: false, siteOrder: 0 })
  const [resetLink, setResetLink] = useState<{ name: string; url: string } | null>(null)

  const makeInvite = async () => {
    try {
      const r = await post<{ path: string }>('/admin/invites', {
        ...inv,
        email: inv.email || null,
        note: inv.note || null,
      })
      setLink(`${location.origin}${r.path}`)
      state.reload()
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }
  const saveMember = async () => {
    if (!editing) return
    try {
      await patch(`/admin/team/${editing.id}`, f)
      setEditing(null)
      state.reload()
      toast('Saved')
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }
  const makeReset = async (m: Member) => {
    if (
      !(await confirm({
        title: `Make a password reset link for ${m.name}?`,
        body: 'It works once, for 2 days. Send it to them yourself.',
        confirm: 'Make link',
      }))
    )
      return
    try {
      const r = await post<{ path: string }>(`/admin/users/${m.id}/reset-link`)
      setResetLink({ name: m.name, url: `${location.origin}${r.path}` })
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }

  return (
    <div className="app-page">
      <PageHead
        title="Team"
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setLink(null)
              setInviteOpen(true)
            }}
          >
            <Icon name="plus" size={16} />
            Invite someone
          </button>
        }
      >
        Who works on Sura, and how they show up on the About page.
      </PageHead>
      <Loaded state={state}>
        {({ team, invites }) => (
          <div className="stack-lg">
            <div className="team-admin">
              {team.map((m) => (
                <article key={m.id} className="card card-pad member-admin">
                  <div className="row" style={{ flexWrap: 'nowrap' }}>
                    <Avatar name={m.name} tone={m.tone} size={44} lastSeen={m.lastSeenAt} />
                    <div className="grow">
                      <h3>
                        {m.name}
                        {m.id === user!.id && <span className="faint"> (you)</span>}
                      </h3>
                      <p className="faint">
                        {ROLE_LABEL[m.role]}
                        {m.title ? ` · ${m.title}` : ''}
                      </p>
                    </div>
                    {m.showOnSite && <span className="tag">On About page</span>}
                  </div>
                  <p className="faint break">{m.email ?? `@${m.username}`}</p>
                  <p className="faint">
                    {m.openTasks} open task{m.openTasks === 1 ? '' : 's'} ·{' '}
                    {online(m.lastSeenAt)
                      ? 'online now'
                      : m.lastSeenAt
                        ? `seen ${ago(m.lastSeenAt)}`
                        : 'never signed in'}
                    {m.status === 'suspended' && ' · paused'}
                  </p>
                  <div className="row">
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        setEditing(m)
                        setF({
                          title: m.title ?? '',
                          bio: m.bio ?? '',
                          showOnSite: m.showOnSite,
                          siteOrder: m.siteOrder,
                        })
                      }}
                    >
                      Edit profile
                    </button>
                    {m.id !== user!.id &&
                      (atLeast(user, 'superadmin') || m.role === 'employee') && (
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          onClick={() => makeReset(m)}
                        >
                          Reset password
                        </button>
                      )}
                  </div>
                </article>
              ))}
            </div>
            <section className="card">
              <div className="card-head">
                <h2>Open invites</h2>
              </div>
              {invites.length ? (
                <div className="list">
                  {invites.map((i) => (
                    <div key={i.id} className="list-item">
                      <Icon name="mail" size={17} />
                      <div className="grow">
                        <div className="list-title">
                          {ROLE_LABEL[i.role]} invite{i.email ? ` for ${i.email}` : ''}
                          {i.project ? ` · ${i.project}` : ''}
                        </div>
                        <div className="list-sub">
                          By {i.createdBy} · expires {dateShort(i.expiresAt)}
                          {i.note ? ` · ${i.note}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        onClick={async () => {
                          if (
                            !(await confirm({
                              title: 'Cancel this invite?',
                              body: 'The link stops working.',
                              confirm: 'Cancel invite',
                              danger: true,
                            }))
                          )
                            return
                          await del(`/admin/invites/${i.id}`)
                          state.reload()
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <Empty icon="mail" title="No open invites" />
              )}
            </section>
          </div>
        )}
      </Loaded>

      <Dialog
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite someone"
        footer={
          !link && (
            <button type="button" className="btn btn-primary" onClick={makeInvite}>
              Make invite link
            </button>
          )
        }
      >
        {link ? (
          <div className="stack-sm">
            <p className="muted">
              Send this link to them. It works once and expires in {inv.days} days. We don’t send
              emails, so share it however you normally talk.
            </p>
            <code className="code-box break">{link}</code>
            <CopyButton text={link} label="Copy link" />
          </div>
        ) : (
          <div className="stack">
            <Select
              label="They join as"
              value={inv.role}
              onChange={(e) => setInv({ ...inv, role: e.target.value })}
              options={[
                { value: 'employee', label: 'Team member (works on assigned projects)' },
                ...(atLeast(user, 'superadmin')
                  ? [{ value: 'admin', label: 'Admin (sees everything, manages the site)' }]
                  : []),
                { value: 'client', label: 'Client' },
              ]}
            />
            <Input
              label="Their email"
              optional
              type="email"
              value={inv.email}
              onChange={(e) => setInv({ ...inv, email: e.target.value })}
              hint="If you fill this in, only this email can use the link."
            />
            <Input
              label="Note for yourself"
              optional
              value={inv.note}
              onChange={(e) => setInv({ ...inv, note: e.target.value })}
              placeholder="e.g. Marco, designer"
            />
            <Select
              label="Link works for"
              value={String(inv.days)}
              onChange={(e) => setInv({ ...inv, days: Number(e.target.value) })}
              options={[
                { value: '1', label: '1 day' },
                { value: '7', label: '7 days' },
                { value: '30', label: '30 days' },
              ]}
            />
          </div>
        )}
      </Dialog>

      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={`Edit ${editing?.name}`}
        footer={
          <button type="button" className="btn btn-primary" onClick={saveMember}>
            Save
          </button>
        }
      >
        <div className="stack">
          <Input
            label="Job title"
            optional
            value={f.title}
            onChange={(e) => setF({ ...f, title: e.target.value })}
            placeholder="Designer, Developer, Co-founder…"
          />
          <TextArea
            label="Short bio"
            optional
            rows={3}
            value={f.bio}
            onChange={(e) => setF({ ...f, bio: e.target.value })}
            hint="Shows on the About page."
          />
          <label className="check">
            <input
              type="checkbox"
              checked={f.showOnSite}
              onChange={(e) => setF({ ...f, showOnSite: e.target.checked })}
            />
            Show on the About page
          </label>
          <Input
            label="Order on the About page"
            type="number"
            value={String(f.siteOrder)}
            onChange={(e) => setF({ ...f, siteOrder: Number(e.target.value) || 0 })}
          />
        </div>
      </Dialog>

      <Dialog
        open={Boolean(resetLink)}
        onClose={() => setResetLink(null)}
        title={`Reset link for ${resetLink?.name}`}
      >
        <div className="stack-sm">
          <code className="code-box break">{resetLink?.url}</code>
          <CopyButton text={resetLink?.url ?? ''} label="Copy link" />
          <p className="faint">Works once, for 2 days. Using it signs them out everywhere.</p>
        </div>
      </Dialog>
    </div>
  )
}

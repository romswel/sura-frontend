import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { isStaff, useAuth } from '../lib/auth'
import { ApiError, del, patch, post, errorText } from '../lib/api'
import { useLoad, useTitle } from '../lib/hooks'
import { ago, ROLE_LABEL } from '../lib/format'
import type { Notification, User } from '../lib/types'
import { Avatar, Empty, Input, Loaded, PageHead, Password, Segmented, TextArea } from '../ui/bits'
import { Icon, type IconName } from '../ui/Icon'
import { useFeedback } from '../ui/feedback'
import { ThemeSwitch } from '../site/Layout'
import { usePulse } from './Portal'

interface Session {
  id: string
  createdAt: number
  lastUsedAt: number
  device: string
  ip: string
  current: boolean
}

function deviceName(ua: string) {
  const os = /iPhone|iPad/.test(ua)
    ? 'iPhone/iPad'
    : /Android/.test(ua)
      ? 'Android'
      : /Windows/.test(ua)
        ? 'Windows'
        : /Mac OS/.test(ua)
          ? 'Mac'
          : /Linux/.test(ua)
            ? 'Linux'
            : 'Unknown device'
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /Chrome\//.test(ua)
      ? 'Chrome'
      : /Firefox\//.test(ua)
        ? 'Firefox'
        : /Safari\//.test(ua)
          ? 'Safari'
          : 'Browser'
  return `${browser} on ${os}`
}

export function Settings() {
  useTitle('Settings')
  const { user, setUser, signOut } = useAuth()
  const { toast, confirm } = useFeedback()
  const navigate = useNavigate()
  const u = user!
  const [f, setF] = useState({
    name: u.name,
    email: u.email ?? '',
    company: u.company ?? '',
    phone: u.phone ?? '',
    title: u.title ?? '',
    bio: u.bio ?? '',
    tone: u.tone,
    currentPassword: '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pw, setPw] = useState({ current: '', next: '', again: '' })
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({})
  const sessions = useLoad<{ sessions: Session[] }>('/auth/sessions')
  const emailChanged = f.email !== (u.email ?? '')

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault()
    setErrors({})
    try {
      const r = await patch<{ user: User }>('/auth/me', {
        ...f,
        email: f.email || null,
        currentPassword: emailChanged ? f.currentPassword : undefined,
      })
      setUser(r.user)
      setF((x) => ({ ...x, currentPassword: '' }))
      toast('Profile saved')
    } catch (err) {
      setErrors(
        err instanceof ApiError && err.field
          ? { [err.field]: err.message }
          : { form: errorText(err) },
      )
    }
  }
  const savePassword = async (e: FormEvent) => {
    e.preventDefault()
    if (pw.next !== pw.again) return setPwErrors({ again: 'The two new passwords don’t match.' })
    setPwErrors({})
    try {
      await post('/auth/password', { current: pw.current, next: pw.next })
      setPw({ current: '', next: '', again: '' })
      sessions.reload()
      toast('Password changed. Other devices were signed out.')
    } catch (err) {
      setPwErrors(
        err instanceof ApiError && err.field
          ? { [err.field]: err.message }
          : { form: errorText(err) },
      )
    }
  }

  return (
    <div className="app-page">
      <PageHead title="Settings" />
      <div className="settings">
        <form className="card card-pad stack" onSubmit={saveProfile}>
          <div className="row" style={{ gap: 14 }}>
            <Avatar name={f.name || u.name} tone={f.tone} size={56} />
            <div>
              <h2 className="card-title">Your profile</h2>
              <p className="faint">
                {ROLE_LABEL[u.role]}
                {u.username ? ` · signs in as @${u.username}` : ''}
              </p>
            </div>
          </div>
          {errors.form && <p className="form-error">{errors.form}</p>}
          <div className="field">
            <span className="label">Avatar color</span>
            <div className="tone-picks">
              {Array.from({ length: 8 }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  className={`tone-pick tone-${i} ${f.tone === i ? 'on' : ''}`}
                  onClick={() => setF({ ...f, tone: i })}
                  aria-label={`Color ${i + 1}`}
                  aria-pressed={f.tone === i}
                />
              ))}
            </div>
          </div>
          <div className="form-grid">
            <Input
              label="Name"
              value={f.name}
              onChange={(e) => setF({ ...f, name: e.target.value })}
              error={errors.name}
              autoComplete="name"
            />
            <Input
              label="Email"
              optional={u.role === 'superadmin'}
              type="email"
              value={f.email}
              onChange={(e) => setF({ ...f, email: e.target.value })}
              error={errors.email}
              autoComplete="email"
            />
            {emailChanged && (
              <Password
                label="Current password (to change email)"
                value={f.currentPassword}
                onChange={(e) => setF({ ...f, currentPassword: e.target.value })}
                error={errors.currentPassword}
                className="span-2"
                autoComplete="current-password"
              />
            )}
            <Input
              label="Phone"
              optional
              value={f.phone}
              onChange={(e) => setF({ ...f, phone: e.target.value })}
              autoComplete="tel"
            />
            {isStaff(u) ? (
              <Input
                label="Job title"
                optional
                value={f.title}
                onChange={(e) => setF({ ...f, title: e.target.value })}
              />
            ) : (
              <Input
                label="Business name"
                optional
                value={f.company}
                onChange={(e) => setF({ ...f, company: e.target.value })}
                autoComplete="organization"
              />
            )}
            {isStaff(u) && (
              <TextArea
                label="About you"
                optional
                rows={3}
                value={f.bio}
                onChange={(e) => setF({ ...f, bio: e.target.value })}
                className="span-2"
                hint="Shown on the About page if an admin turns it on."
              />
            )}
          </div>
          <div className="form-actions">
            <button className="btn btn-primary">Save profile</button>
          </div>
        </form>

        <div className="stack">
          <section className="card card-pad stack">
            <h2 className="card-title">Look</h2>
            <ThemeSwitch />
            <p className="faint">Saved on this device.</p>
          </section>

          <form className="card card-pad stack" onSubmit={savePassword}>
            <h2 className="card-title">Password</h2>
            {pwErrors.form && <p className="form-error">{pwErrors.form}</p>}
            <Password
              label="Current password"
              value={pw.current}
              onChange={(e) => setPw({ ...pw, current: e.target.value })}
              error={pwErrors.current}
              autoComplete="current-password"
            />
            <Password
              label="New password"
              value={pw.next}
              onChange={(e) => setPw({ ...pw, next: e.target.value })}
              error={pwErrors.next}
              hint="At least 10 characters."
              autoComplete="new-password"
            />
            <Password
              label="New password again"
              value={pw.again}
              onChange={(e) => setPw({ ...pw, again: e.target.value })}
              error={pwErrors.again}
              autoComplete="new-password"
            />
            <div className="form-actions">
              <button className="btn btn-primary" disabled={!pw.current || !pw.next}>
                Change password
              </button>
            </div>
          </form>
        </div>

        <section className="card">
          <div className="card-head">
            <h2>Where you’re signed in</h2>
            <button
              type="button"
              className="btn btn-sm"
              onClick={async () => {
                if (
                  !(await confirm({
                    title: 'Sign out of every other device?',
                    confirm: 'Sign out others',
                  }))
                )
                  return
                await post('/auth/sessions/sign-out-others')
                sessions.reload()
                toast('Other devices signed out')
              }}
            >
              Sign out others
            </button>
          </div>
          <Loaded state={sessions}>
            {({ sessions: list }) => (
              <div className="list">
                {list.map((s) => (
                  <div key={s.id} className="list-item">
                    <Icon
                      name={/iPhone|Android/.test(s.device) ? 'phoneDevice' : 'monitor'}
                      size={18}
                    />
                    <div className="grow">
                      <div className="list-title">
                        {deviceName(s.device)}
                        {s.current && (
                          <span className="pill pill-ok" style={{ marginLeft: 8 }}>
                            This device
                          </span>
                        )}
                      </div>
                      <div className="list-sub">
                        Last used {ago(s.lastUsedAt)} · signed in {ago(s.createdAt)}
                      </div>
                    </div>
                    {!s.current && (
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        onClick={async () => {
                          await del(`/auth/sessions/${encodeURIComponent(s.id)}`)
                          sessions.reload()
                        }}
                      >
                        Sign out
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Loaded>
        </section>

        <section className="card card-pad stack-sm">
          <h2 className="card-title">Sign out</h2>
          <p className="muted">Clears drafts saved on this device too.</p>
          <div>
            <button
              type="button"
              className="btn"
              onClick={async () => {
                await signOut()
                navigate('/')
              }}
            >
              <Icon name="logout" size={15} />
              Sign out
            </button>
          </div>
          {!isStaff(u) && (
            <p className="faint">
              Want your account deleted? Message the team and we’ll remove it and everything in it.
            </p>
          )}
        </section>
      </div>
    </div>
  )
}

const NOTE_ICON: Record<string, IconName> = {
  inquiry: 'inbox',
  project: 'folder',
  task: 'check',
  approval: 'check',
  scope: 'list',
  quote: 'receipt',
  message: 'chat',
  account: 'user',
  review: 'star',
  vault: 'key',
}

export function Notifications() {
  useTitle('Notifications')
  const state = useLoad<{ notifications: Notification[] }>('/notifications')
  const pulse = usePulse()
  const navigate = useNavigate()
  const [show, setShow] = useState<'all' | 'unread'>('all')
  const list = (state.data?.notifications ?? []).filter((n) => show === 'all' || !n.read)
  return (
    <div className="app-page narrow-page">
      <PageHead
        title="Notifications"
        actions={
          <>
            <button
              type="button"
              className="btn"
              onClick={async () => {
                await post('/notifications/read', {})
                state.reload()
                pulse.refresh()
              }}
            >
              Mark all read
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={async () => {
                await del('/notifications')
                state.reload()
              }}
            >
              Clear read
            </button>
          </>
        }
      />
      <Segmented
        label="Show"
        value={show}
        onChange={setShow}
        options={[
          { value: 'all', label: 'All' },
          { value: 'unread', label: 'Unread' },
        ]}
      />
      <div className="my-tasks">
        <Loaded state={state}>
          {() =>
            list.length ? (
              <div className="card list">
                {list.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    className={`list-item note-row ${n.read ? '' : 'unread'}`}
                    onClick={async () => {
                      if (!n.read)
                        await post('/notifications/read', { ids: [n.id] }).catch(() => {})
                      pulse.refresh()
                      if (n.link) navigate(n.link)
                      else state.reload()
                    }}
                  >
                    <span className="chat-icon">
                      <Icon name={NOTE_ICON[n.kind] ?? 'bell'} size={17} />
                    </span>
                    <div className="grow">
                      <div className="list-title">{n.title}</div>
                      {n.body && <div className="list-sub">{n.body}</div>}
                    </div>
                    <span className="faint nowrap">{ago(n.createdAt)}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="card">
                <Empty icon="bell" title="Nothing new" />
              </div>
            )
          }
        </Loaded>
      </div>
    </div>
  )
}

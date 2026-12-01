import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { useAuth } from '../lib/auth'
import { ApiError, get, post, errorText } from '../lib/api'
import { useTitle } from '../lib/hooks'
import type { User } from '../lib/types'
import { Input, Password, Spinner } from '../ui/bits'
import { Icon } from '../ui/Icon'
import { Mark } from '../ui/Brand'
import { ROLE_LABEL } from '../lib/format'

export const safeNext = (next: string | null) =>
  next && next.startsWith('/') && !next.startsWith('//') ? next : '/app'

function AuthShell({
  title,
  sub,
  children,
  foot,
}: {
  title: string
  sub?: string
  children: React.ReactNode
  foot?: React.ReactNode
}) {
  return (
    <div className="auth">
      <div className="auth-card card rise">
        <Mark size={36} />
        <h1>{title}</h1>
        {sub && <p className="muted">{sub}</p>}
        {children}
      </div>
      {foot && <div className="auth-foot">{foot}</div>}
    </div>
  )
}

type Errors = Record<string, string | undefined>
const fieldError = (err: unknown): Errors =>
  err instanceof ApiError && err.field ? { [err.field]: err.message } : { form: errorText(err) }

export function Login() {
  useTitle('Sign in')
  const { user, setUser } = useAuth()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  if (user) return <Navigate to={safeNext(params.get('next'))} replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setErrors({})
    try {
      const res = await post<{ user: User }>('/auth/login', { login, password, remember })
      setUser(res.user)
      navigate(safeNext(params.get('next')), { replace: true })
    } catch (err) {
      setErrors(
        err instanceof ApiError && err.status === 401 ? { form: err.message } : fieldError(err),
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      sub="Sign in to see your projects and messages."
      foot={
        <>
          New here?{' '}
          <Link
            to={`/register${params.get('next') ? `?next=${encodeURIComponent(params.get('next')!)}` : ''}`}
          >
            Create an account
          </Link>
        </>
      }
    >
      <form className="stack" onSubmit={submit} noValidate>
        {errors.form && (
          <p className="form-error" role="alert">
            {errors.form}
          </p>
        )}
        <Input
          label="Email or username"
          value={login}
          onChange={(e) => setLogin(e.target.value)}
          autoComplete="username"
          required
          autoFocus
          error={errors.login}
        />
        <Password
          label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
          error={errors.password}
        />
        <div className="row-between">
          <label className="check">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            Keep me signed in
          </label>
          <details className="forgot">
            <summary>Forgot password?</summary>
            <p className="muted">
              Message us from the <Link to="/contact#question">contact page</Link> with your account
              email. We’ll send you a one-time link to set a new password.
            </p>
          </details>
        </div>
        <button className="btn btn-primary btn-lg btn-block" disabled={busy || !login || !password}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </AuthShell>
  )
}

interface InviteInfo {
  valid: boolean
  role?: 'admin' | 'employee' | 'client'
  email?: string | null
  project?: string | null
  inviter?: string
}

export function Register() {
  useTitle('Create an account')
  const { user, setUser } = useAuth()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const token = params.get('invite')
  const [invite, setInvite] = useState<InviteInfo | null>(null)
  const [form, setForm] = useState({ name: '', email: '', password: '', company: '', phone: '' })
  const [agree, setAgree] = useState(false)
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Errors>({})

  useEffect(() => {
    if (!token) return
    get<InviteInfo>(`/auth/invite/${encodeURIComponent(token)}`)
      .then((i) => {
        setInvite(i)
        if (i.email) setForm((f) => ({ ...f, email: i.email! }))
      })
      .catch(() => setInvite({ valid: false }))
  }, [token])

  if (user) return <Navigate to={safeNext(params.get('next'))} replace />
  if (token && !invite) return <Spinner />
  const staffInvite = invite?.valid && invite.role !== 'client'
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!agree)
      return setErrors({ agree: 'Please confirm you’ve read how we handle your information.' })
    setBusy(true)
    setErrors({})
    try {
      const res = await post<{ user: User }>('/auth/register', {
        ...form,
        invite: token ?? undefined,
      })
      setUser(res.user)
      navigate(safeNext(params.get('next')), { replace: true })
    } catch (err) {
      setErrors(fieldError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title={staffInvite ? 'Join the Sura team' : 'Create your account'}
      sub={
        staffInvite
          ? undefined
          : 'Your account is where your project lives: chat, progress, previews and approvals.'
      }
      foot={
        <>
          Already have an account? <Link to="/login">Sign in</Link>
        </>
      }
    >
      {token && invite && !invite.valid && (
        <p className="form-error">
          This invite link has expired or was already used. Ask for a new one, or sign up as a
          client below.
        </p>
      )}
      {invite?.valid && (
        <div className="invite-banner">
          <Icon name="mail" size={18} />
          <p>
            {invite.inviter} invited you as <strong>{ROLE_LABEL[invite.role!]}</strong>
            {invite.project ? (
              <>
                {' '}
                on <strong>{invite.project}</strong>
              </>
            ) : null}
            .
          </p>
        </div>
      )}
      <form className="stack" onSubmit={submit} noValidate>
        {errors.form && (
          <p className="form-error" role="alert">
            {errors.form}
          </p>
        )}
        <Input
          label="Your name"
          value={form.name}
          onChange={set('name')}
          autoComplete="name"
          required
          autoFocus
          error={errors.name}
        />
        <Input
          label="Email"
          type="email"
          value={form.email}
          onChange={set('email')}
          autoComplete="email"
          required
          error={errors.email}
          readOnly={Boolean(invite?.valid && invite.email)}
        />
        <Password
          label="Password"
          value={form.password}
          onChange={set('password')}
          autoComplete="new-password"
          hint="At least 10 characters. A short sentence works well."
          error={errors.password}
        />
        {!staffInvite && (
          <div className="form-grid">
            <Input
              label="Business name"
              optional
              value={form.company}
              onChange={set('company')}
              autoComplete="organization"
              error={errors.company}
            />
            <Input
              label="Phone"
              optional
              type="tel"
              value={form.phone}
              onChange={set('phone')}
              autoComplete="tel"
              error={errors.phone}
            />
          </div>
        )}
        <label className="check">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span>
            I’ve read{' '}
            <Link to="/privacy" target="_blank" className="text-link">
              what Sura keeps and why
            </Link>
            .
          </span>
        </label>
        {errors.agree && <p className="field-error">{errors.agree}</p>}
        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>
          {busy ? 'Creating your account…' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  )
}

export function Reset() {
  useTitle('Set a new password')
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (password !== again) return setErrors({ again: 'The two passwords don’t match.' })
    setBusy(true)
    setErrors({})
    try {
      await post('/auth/reset', { token, password })
      setDone(true)
    } catch (err) {
      setErrors(fieldError(err))
    } finally {
      setBusy(false)
    }
  }
  if (!token)
    return (
      <AuthShell
        title="Reset link missing"
        sub="Open the full link the team sent you. If it doesn’t work, ask for a new one."
      >
        <Link to="/login" className="btn btn-block">
          Back to sign in
        </Link>
      </AuthShell>
    )
  if (done)
    return (
      <AuthShell
        title="Password changed"
        sub="You’ve been signed out everywhere. Sign in with your new password."
      >
        <Link to="/login" className="btn btn-primary btn-lg btn-block">
          Sign in
        </Link>
      </AuthShell>
    )
  return (
    <AuthShell title="Set a new password">
      <form className="stack" onSubmit={submit} noValidate>
        {(errors.form || errors.token) && (
          <p className="form-error">{errors.form ?? errors.token}</p>
        )}
        <Password
          label="New password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          hint="At least 10 characters."
          error={errors.password}
          autoFocus
        />
        <Password
          label="Type it again"
          value={again}
          onChange={(e) => setAgain(e.target.value)}
          autoComplete="new-password"
          error={errors.again}
        />
        <button className="btn btn-primary btn-lg btn-block" disabled={busy || !password}>
          {busy ? 'Saving…' : 'Save new password'}
        </button>
      </form>
    </AuthShell>
  )
}

export function Setup() {
  useTitle('First-time setup')
  const { setUser } = useAuth()
  const navigate = useNavigate()
  const [status, setStatus] = useState<{ open: boolean; hasSuperadmin: boolean } | null>(null)
  const [form, setForm] = useState({ token: '', username: '', name: '', email: '', password: '' })
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  useEffect(() => {
    get<{ open: boolean; hasSuperadmin: boolean }>('/auth/setup')
      .then(setStatus)
      .catch((err) => setErrors({ form: errorText(err) }))
  }, [])
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }))
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setErrors({})
    try {
      const res = await post<{ user: User }>('/auth/setup', form)
      setUser(res.user)
      navigate('/app', { replace: true })
    } catch (err) {
      setErrors(fieldError(err))
    } finally {
      setBusy(false)
    }
  }
  if (!status)
    return errors.form ? (
      <AuthShell title="Setup">{<p className="form-error">{errors.form}</p>}</AuthShell>
    ) : (
      <Spinner />
    )
  if (!status.open)
    return (
      <AuthShell
        title={status.hasSuperadmin ? 'Setup is finished' : 'Setup is closed'}
        sub={
          status.hasSuperadmin
            ? 'The owner account already exists. Sign in instead.'
            : 'Add SETUP_TOKEN on the server to open this page once.'
        }
      >
        <Link to="/login" className="btn btn-primary btn-block">
          Sign in
        </Link>
      </AuthShell>
    )
  return (
    <AuthShell
      title="Create the owner account"
      sub="This is the superadmin login. It sees and manages everything. You only do this once."
    >
      <form className="stack" onSubmit={submit} noValidate>
        {errors.form && <p className="form-error">{errors.form}</p>}
        <Password
          label="Setup code"
          value={form.token}
          onChange={set('token')}
          hint="The SETUP_TOKEN value set on the server."
          error={errors.token}
          autoComplete="off"
        />
        <Input
          label="Username"
          value={form.username}
          onChange={set('username')}
          autoComplete="username"
          hint="What you’ll sign in with."
          error={errors.username}
        />
        <Input
          label="Your name"
          value={form.name}
          onChange={set('name')}
          autoComplete="name"
          error={errors.name}
        />
        <Input
          label="Email"
          optional
          type="email"
          value={form.email}
          onChange={set('email')}
          autoComplete="email"
          error={errors.email}
        />
        <Password
          label="Password"
          value={form.password}
          onChange={set('password')}
          autoComplete="new-password"
          hint="At least 10 characters. Make this one strong."
          error={errors.password}
        />
        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>
          {busy ? 'Creating…' : 'Create owner account'}
        </button>
      </form>
    </AuthShell>
  )
}

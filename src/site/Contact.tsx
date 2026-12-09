import { useEffect, useState, type FormEvent } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { ApiError, post, errorText } from '../lib/api'
import { useTitle } from '../lib/hooks'
import { useAuth } from '../lib/auth'
import { Input, Segmented, TextArea } from '../ui/bits'
import { Icon } from '../ui/Icon'
import { InquiryWizard } from './InquiryWizard'
import { useSite } from './Layout'
import { Watermark } from './Watermark'

function QuickQuestion() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '', website: '' })
  const [sent, setSent] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setErrors({})
    try {
      const res = await post<{ ref?: string }>('/public/question', form)
      setSent(res.ref ?? 'sent')
    } catch (err) {
      setErrors(
        err instanceof ApiError && err.field
          ? { [err.field]: err.message }
          : { form: errorText(err) },
      )
    } finally {
      setBusy(false)
    }
  }
  if (sent)
    return (
      <div className="card card-pad sent">
        <span className="perk-icon">
          <Icon name="check" size={20} />
        </span>
        <h2>Got it, thank you</h2>
        <p className="muted">
          We’ll reply to your email. Your reference is <span className="mono">{sent}</span>.
        </p>
      </div>
    )
  return (
    <form className="card card-pad stack" onSubmit={submit} noValidate>
      <div>
        <h2>Ask a quick question</h2>
        <p className="muted">No account needed. We reply by email.</p>
      </div>
      {errors.form && <p className="form-error">{errors.form}</p>}
      <div className="form-grid">
        <Input
          label="Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          autoComplete="name"
          error={errors.name}
        />
        <Input
          label="Email"
          type="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          autoComplete="email"
          error={errors.email}
        />
      </div>
      <TextArea
        label="Your question"
        rows={5}
        value={form.message}
        onChange={(e) => setForm({ ...form, message: e.target.value })}
        error={errors.message}
      />
      {/* Bots fill this in; people never see it. */}
      <input
        className="hp"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={form.website}
        onChange={(e) => setForm({ ...form, website: e.target.value })}
        name="website"
      />
      <div className="form-actions">
        <button className="btn btn-primary" disabled={busy}>
          {busy ? 'Sending…' : 'Send question'}
        </button>
      </div>
    </form>
  )
}

export function Contact() {
  useTitle('Contact')
  const { settings } = useSite()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { hash } = useLocation()
  const [mode, setMode] = useState<'project' | 'question'>(
    hash === '#question' ? 'question' : 'project',
  )
  useEffect(() => {
    if (hash === '#question') setMode('question')
  }, [hash])
  const c = settings?.contact
  const channels = c
    ? (
        [
          ['mail', 'Email', c.email, `mailto:${c.email}`],
          ['phone', 'Phone', c.phone, `tel:${c.phone.replace(/[^\d+]/g, '')}`],
          ['globe', 'Facebook', c.facebook ? 'Facebook page' : '', c.facebook],
          ['globe', 'Instagram', c.instagram ? 'Instagram' : '', c.instagram],
          ['globe', 'TikTok', c.tiktok ? 'TikTok' : '', c.tiktok],
        ] as const
      ).filter(([, , v]) => v)
    : []

  return (
    <Watermark>
      <div className="wrap page">
        <header className="page-hero">
          <p className="kicker">Contact</p>
          <h1 className="display-sm">Let’s talk about your website</h1>
          <p className="section-lead">
            Send a full project inquiry, or just ask something first. Both are free.
          </p>
        </header>
        <div className="contact">
          <div className="stack">
            <Segmented
              label="What would you like to do?"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'project', label: 'Start a project', icon: 'folder' },
                { value: 'question', label: 'Quick question', icon: 'help' },
              ]}
            />
            {mode === 'project' ? (
              <InquiryWizard
                templateSlug={params.get('template')}
                onSent={(inq) => navigate(`/app/inquiries/${inq.id}?sent=1`)}
              />
            ) : user ? (
              <div className="card card-pad stack">
                <h2>You’re signed in</h2>
                <p className="muted">
                  Ask us anything from your account’s Messages. The whole team sees it and you’ll
                  get the reply there.
                </p>
                <div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => navigate('/app/messages?support=1')}
                  >
                    Message the team
                  </button>
                </div>
              </div>
            ) : (
              <QuickQuestion />
            )}
          </div>
          <aside className="contact-side stack">
            <div className="card card-pad stack-sm">
              <h3>What happens next</h3>
              <ol className="next-steps">
                <li>We read your inquiry and reply in your account chat.</li>
                <li>We talk through what you need and send a quote.</li>
                <li>Once you’re happy with it, your project page opens and we start.</li>
              </ol>
            </div>
            {(channels.length > 0 || c?.address || c?.hours) && (
              <div className="card card-pad stack-sm">
                <h3>Other ways to reach us</h3>
                {channels.map(([icon, label, value, href]) => (
                  <a
                    key={label}
                    href={href}
                    className="channel"
                    target={href.startsWith('http') ? '_blank' : undefined}
                    rel="noreferrer"
                  >
                    <Icon name={icon} size={17} />
                    <span>
                      <span className="faint">{label}</span>
                      <br />
                      {value}
                    </span>
                  </a>
                ))}
                {c?.address && (
                  <p className="muted">
                    <Icon name="pin" size={15} /> {c.address}
                  </p>
                )}
                {c?.hours && (
                  <p className="muted">
                    <Icon name="clock" size={15} /> {c.hours}
                  </p>
                )}
              </div>
            )}
          </aside>
        </div>
      </div>
    </Watermark>
  )
}

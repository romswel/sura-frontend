import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../lib/auth'
import { ApiError, post, errorText } from '../lib/api'
import { useDraft, useLoad } from '../lib/hooks'
import type { Inquiry, Template, User } from '../lib/types'
import { CheckGrid, Chips, Input, Password, Select, SelectOrType, TextArea } from '../ui/bits'
import { Icon } from '../ui/Icon'
import { TemplatePreview } from '../ui/TemplatePreview'
import { useSite } from './Layout'

// The project inquiry, step by step. Used on /contact (with sign-up at the end for new people)
// and inside the account at /app/inquiries/new. What people type is kept as a draft.

// The last choice in each list lets people type their own in the same box.
const KIND_OTHER = 'Something else'
const TYPE_OTHER = 'Other'
const KINDS = ['Info website', 'Online store', 'Menu', 'Booking', 'Portfolio', KIND_OTHER]
const TYPES = [
  'Food & Drink',
  'Retail',
  'Beauty & Wellness',
  'Services',
  'Health',
  'Hospitality',
  'Education',
  'Creative',
  TYPE_OTHER,
]
const PAGES = [
  'Home',
  'About',
  'Services',
  'Products',
  'Menu',
  'Gallery',
  'Booking',
  'Contact',
  'FAQ',
  'Blog',
]
const FEATURES = [
  'Contact form',
  'Click to call',
  'Map and directions',
  'Online ordering',
  'Booking requests',
  'Product search',
  'Photo gallery',
  'Reviews section',
  'Chat button',
  'Online payment',
  'Member login',
  'Multiple languages',
]
const STYLES = ['Clean', 'Warm', 'Bold', 'Elegant', 'Playful', 'Minimal', 'Dark', 'Professional']
const STEPS = ['Business', 'Website', 'Look', 'Budget', 'Send']

interface Draft {
  businessName: string
  businessType: string
  /** What they typed after picking "Other". */
  businessOther: string
  websiteKind: string
  /** What they typed after picking "Something else". */
  websiteKindOther: string
  templateId: string
  pages: string[]
  features: string[]
  style: string[]
  colors: string[]
  references: string
  notes: string
  budget: string
  timeline: string
  details: string
  phone: string
}

const EMPTY: Draft = {
  businessName: '',
  businessType: '',
  businessOther: '',
  websiteKind: '',
  websiteKindOther: '',
  templateId: '',
  pages: ['Home', 'Contact'],
  features: [],
  style: [],
  colors: [],
  references: '',
  notes: '',
  budget: '',
  timeline: '',
  details: '',
  phone: '',
}

export function InquiryWizard({
  templateSlug,
  onSent,
}: {
  templateSlug?: string | null
  onSent: (inquiry: Inquiry) => void
}) {
  const { user, setUser } = useAuth()
  const { settings } = useSite()
  const templates = useLoad<{ templates: Template[] }>('/public/templates').data?.templates ?? []
  const [step, setStep] = useState(0)
  const [saved, setD, draft] = useDraft<Draft>(`inquiry.${user?.id ?? 'guest'}`, EMPTY)
  // A draft saved before a field was added won't have it, so fill the gaps.
  const d: Draft = { ...EMPTY, ...saved }
  const [account, setAccount] = useState({ name: '', email: '', password: '' })
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})
  const [busy, setBusy] = useState(false)

  // A template picked on the store page wins over the draft.
  useEffect(() => {
    if (!templateSlug || !templates.length) return
    const t = templates.find((x) => x.slug === templateSlug)
    if (t && d.templateId !== t.id)
      setD((old) => ({
        ...old,
        templateId: t.id,
        businessType: old.businessType || (TYPES.includes(t.category) ? t.category : ''),
        pages: [...new Set([...old.pages, ...t.pages])],
        features: [...new Set([...old.features, ...t.features])],
      }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateSlug, templates.length])

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((old) => ({ ...old, [k]: v }))
  const chosen = templates.find((t) => t.id === d.templateId)
  // Typed answers replace "Other" / "Something else"; left empty, the choice itself is sent.
  const businessType =
    d.businessType === TYPE_OTHER ? d.businessOther.trim() || TYPE_OTHER : d.businessType
  const websiteKind =
    d.websiteKind === KIND_OTHER ? d.websiteKindOther.trim() || KIND_OTHER : d.websiteKind

  const check = (s: number) => {
    const e: Record<string, string> = {}
    if (s === 0 && !d.businessName.trim()) e.businessName = 'What’s the name of your business?'
    if (s === 3 && d.details.trim().length < 10) e.details = 'A sentence or two helps us a lot.'
    setErrors(e)
    return !Object.keys(e).length
  }
  const next = () => check(step) && setStep((s) => Math.min(s + 1, STEPS.length - 1))
  const back = () => setStep((s) => Math.max(s - 1, 0))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    // Only the last step sends. Enter in a field on an earlier step just moves on.
    if (step < STEPS.length - 1) return next()
    if (!check(0) || !check(3)) return setStep(!d.businessName.trim() ? 0 : 3)
    setBusy(true)
    setErrors({})
    try {
      if (!user) {
        const res = await post<{ user: User }>('/auth/register', {
          ...account,
          company: d.businessName,
          phone: d.phone || undefined,
        })
        setUser(res.user)
      }
      const res = await post<{ inquiry: Inquiry }>('/inquiries', {
        businessName: d.businessName,
        businessType: businessType || undefined,
        websiteKind: websiteKind || undefined,
        templateId: d.templateId || undefined,
        pages: d.pages,
        features: d.features,
        design: {
          style: d.style.join(', ') || undefined,
          colors: d.colors,
          references: d.references
            .split(/\s*\n\s*|\s*,\s*/)
            .filter(Boolean)
            .slice(0, 5),
          notes: d.notes || undefined,
        },
        budget: d.budget || undefined,
        timeline: d.timeline || undefined,
        details: d.details,
        phone: d.phone || undefined,
      })
      draft.clear()
      // A visitor who signed up here typed into the "guest" draft; don't leave it on this device.
      try {
        localStorage.removeItem('sura.draft.inquiry.guest')
      } catch {
        /* ignore */
      }
      setD(EMPTY)
      onSent(res.inquiry)
    } catch (err) {
      if (err instanceof ApiError && err.field) {
        setErrors({ [err.field]: err.message })
        if (['businessName'].includes(err.field)) setStep(0)
        if (['details', 'budget', 'timeline'].includes(err.field)) setStep(3)
      } else setErrors({ form: errorText(err) })
    } finally {
      setBusy(false)
    }
  }

  const closed = settings?.site.inquiriesOpen === false

  return (
    <form className="wizard card" onSubmit={submit} noValidate>
      <ol className="wizard-steps" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s} className={i === step ? 'on' : i < step ? 'done' : ''}>
            <button
              type="button"
              onClick={() => (i < step || check(step)) && setStep(i)}
              aria-current={i === step ? 'step' : undefined}
            >
              <span className="wizard-dot">
                {i < step ? <Icon name="check" size={13} /> : i + 1}
              </span>
              <span className="wizard-label">{s}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="wizard-body">
        {closed && (
          <p className="form-note">
            We’re not taking new projects at the moment. You can still send a quick question below.
          </p>
        )}
        {draft.restored && step === 0 && d.businessName && (
          <p className="form-note">We kept what you typed last time.</p>
        )}

        {step === 0 && (
          <div className="stack">
            <h2>Tell us about your business</h2>
            <Input
              label="Business name"
              value={d.businessName}
              onChange={(e) => set('businessName', e.target.value)}
              error={errors.businessName}
              autoFocus
            />
            <SelectOrType
              label="Type of business"
              options={TYPES}
              other={TYPE_OTHER}
              value={d.businessType}
              onChange={(v) => set('businessType', v)}
              text={d.businessOther}
              onText={(v) => set('businessOther', v)}
              placeholder="Pick one"
              textPlaceholder="Describe your business here"
            />
            <Input
              label="Phone"
              optional
              type="tel"
              value={d.phone}
              onChange={(e) => set('phone', e.target.value)}
              hint="Only if you’d like a call."
            />
          </div>
        )}

        {step === 1 && (
          <div className="stack">
            <h2>Plan your website</h2>
            <SelectOrType
              label="Choose website type"
              options={KINDS}
              other={KIND_OTHER}
              value={d.websiteKind}
              onChange={(v) => set('websiteKind', v)}
              text={d.websiteKindOther}
              onText={(v) => set('websiteKindOther', v)}
              placeholder="Pick one"
              textPlaceholder="Describe your website here"
            />
            <div className="field">
              <span className="label">
                Start from a template <span className="optional">optional</span>
              </span>
              <div className="wizard-templates">
                <button
                  type="button"
                  className={`wizard-tpl ${!d.templateId ? 'on' : ''}`}
                  onClick={() => set('templateId', '')}
                >
                  <span className="wizard-tpl-none">
                    <Icon name="edit" size={20} />
                  </span>
                  <span>No template</span>
                </button>
                {templates.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`wizard-tpl ${d.templateId === t.id ? 'on' : ''}`}
                    onClick={() => set('templateId', t.id)}
                    aria-pressed={d.templateId === t.id}
                  >
                    <span className="wizard-tpl-frame">
                      <TemplatePreview template={t} />
                    </span>
                    <span>{t.name}</span>
                  </button>
                ))}
              </div>
            </div>
            <CheckGrid
              label="Website contents"
              options={PAGES}
              value={d.pages}
              onChange={(v) => set('pages', v)}
              allowCustom
              placeholder="Another page"
            />
            <CheckGrid
              label="Features"
              options={FEATURES}
              value={d.features}
              onChange={(v) => set('features', v)}
              allowCustom
              placeholder="Another feature"
            />
          </div>
        )}

        {step === 2 && (
          <div className="stack">
            <h2>How should it feel?</h2>
            <div className="field">
              <span className="label">Style</span>
              <Chips options={STYLES} value={d.style} onChange={(v) => set('style', v)} />
            </div>
            <div className="field">
              <span className="label">
                Brand colors <span className="optional">optional, up to 4</span>
              </span>
              <div className="row">
                {d.colors.map((c, i) => (
                  <span key={i} className="color-pick">
                    <input
                      type="color"
                      value={c}
                      onChange={(e) =>
                        set(
                          'colors',
                          d.colors.map((x, j) => (j === i ? e.target.value : x)),
                        )
                      }
                      aria-label={`Color ${i + 1}`}
                    />
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Remove color ${i + 1}`}
                      onClick={() =>
                        set(
                          'colors',
                          d.colors.filter((_, j) => j !== i),
                        )
                      }
                    >
                      <Icon name="x" size={14} />
                    </button>
                  </span>
                ))}
                {d.colors.length < 4 && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() =>
                      set('colors', [...d.colors, chosen?.palette.accent ?? '#888888'])
                    }
                  >
                    <Icon name="plus" size={14} />
                    Add a color
                  </button>
                )}
              </div>
            </div>
            <TextArea
              label="Web design reference/inspiration"
              optional
              rows={2}
              value={d.references}
              onChange={(e) => set('references', e.target.value)}
              placeholder="One link per line"
              hint="Any site, even from a different kind of business."
            />
            <TextArea
              label="Notes to developers"
              optional
              rows={3}
              value={d.notes}
              onChange={(e) => set('notes', e.target.value)}
              placeholder="Your logo, photos you have, things you don’t like…"
            />
          </div>
        )}

        {step === 3 && (
          <div className="stack">
            <h2>Budget and timing</h2>
            <div className="form-grid">
              <Select
                label="Budget"
                optional
                value={d.budget}
                onChange={(e) => set('budget', e.target.value)}
                options={[
                  { value: '', label: 'Prefer not to say' },
                  ...(settings?.inquiry.budgets ?? []),
                ]}
                hint={settings?.site.currency ? `In ${settings.site.currency}` : undefined}
              />
              <Select
                label="When do you need it?"
                optional
                value={d.timeline}
                onChange={(e) => set('timeline', e.target.value)}
                options={[{ value: '', label: 'Not sure' }, ...(settings?.inquiry.timelines ?? [])]}
              />
            </div>
            <TextArea
              label="Tell us about your project"
              rows={6}
              value={d.details}
              onChange={(e) => set('details', e.target.value)}
              error={errors.details}
              placeholder="What do you sell or do? Who are your customers? What should people be able to do on the site?"
            />
          </div>
        )}

        {step === 4 && (
          <div className="stack">
            <h2>{user ? 'Check and send' : 'Last step: your account'}</h2>
            <dl className="summary">
              <div>
                <dt>Business</dt>
                <dd>
                  {d.businessName}
                  {businessType && <span className="muted"> · {businessType}</span>}
                </dd>
              </div>
              <div>
                <dt>Website</dt>
                <dd>
                  {[websiteKind, chosen ? `${chosen.name} template` : null]
                    .filter(Boolean)
                    .join(' · ') || 'Not decided'}
                </dd>
              </div>
              <div>
                <dt>Contents</dt>
                <dd>{d.pages.join(', ') || 'Not decided'}</dd>
              </div>
              <div>
                <dt>Features</dt>
                <dd>{d.features.join(', ') || 'Not decided'}</dd>
              </div>
              <div>
                <dt>Budget</dt>
                <dd>
                  {d.budget || 'Not said'} · {d.timeline || 'No date yet'}
                </dd>
              </div>
            </dl>
            {!user && (
              <div className="stack wizard-account">
                <p className="muted">
                  We’ll make an account for you with this, so you can follow your inquiry and chat
                  with us.
                </p>
                <Input
                  label="Your name"
                  value={account.name}
                  onChange={(e) => setAccount({ ...account, name: e.target.value })}
                  autoComplete="name"
                  error={errors.name}
                />
                <Input
                  label="Email"
                  type="email"
                  value={account.email}
                  onChange={(e) => setAccount({ ...account, email: e.target.value })}
                  autoComplete="email"
                  error={errors.email}
                />
                <Password
                  label="Choose a password"
                  value={account.password}
                  onChange={(e) => setAccount({ ...account, password: e.target.value })}
                  autoComplete="new-password"
                  hint="At least 10 characters."
                  error={errors.password}
                />
                <p className="faint">
                  Already have an account?{' '}
                  <Link className="text-link" to="/login?next=/contact">
                    Sign in first
                  </Link>{' '}
                  and your answers stay here.
                </p>
              </div>
            )}
            {errors.form && (
              <p className="form-error" role="alert">
                {errors.form}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="wizard-foot">
        {step > 0 ? (
          <button type="button" className="btn" onClick={back}>
            <Icon name="arrow-left" size={16} />
            Back
          </button>
        ) : (
          <span />
        )}
        {/* Different keys on purpose: if React reused one button and flipped it from "button" to
            "submit" during the click on Next, the browser would submit the form on that click. */}
        {step < STEPS.length - 1 ? (
          <button key="next" type="button" className="btn btn-primary" onClick={next}>
            Next
            <Icon name="arrow-right" size={16} />
          </button>
        ) : (
          <button key="send" type="submit" className="btn btn-primary" disabled={busy || closed}>
            {busy ? 'Sending…' : user ? 'Send inquiry' : 'Create account and send'}
          </button>
        )}
      </div>
    </form>
  )
}

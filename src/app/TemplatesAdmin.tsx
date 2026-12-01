import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ApiError, del, post, put, errorText } from '../lib/api'
import { useLoad, useTitle } from '../lib/hooks'
import { ago } from '../lib/format'
import type { Layout, Palette, Template } from '../lib/types'
import {
  Back,
  Chips,
  Empty,
  Input,
  Loaded,
  PageHead,
  Segmented,
  Select,
  Status,
  TextArea,
} from '../ui/bits'
import { Icon } from '../ui/Icon'
import { useFeedback } from '../ui/feedback'
import { LAYOUT_OPTIONS, PALETTE_PRESETS, TemplatePreview } from '../ui/TemplatePreview'

export function TemplatesAdmin() {
  useTitle('Templates')
  const state = useLoad<{ templates: Template[] }>('/admin/templates')
  const [show, setShow] = useState<'all' | 'published' | 'draft'>('all')
  const [q, setQ] = useState('')
  const list = useMemo(
    () =>
      (state.data?.templates ?? []).filter(
        (t) =>
          (show === 'all' || t.status === show) &&
          `${t.name} ${t.category}`.toLowerCase().includes(q.toLowerCase()),
      ),
    [state.data, show, q],
  )
  return (
    <div className="app-page">
      <PageHead
        title="Templates"
        actions={
          <Link to="/app/templates/new" className="btn btn-primary">
            <Icon name="plus" size={16} />
            New template
          </Link>
        }
      >
        What visitors see in the template store. Drafts stay hidden until you publish.
      </PageHead>
      <div className="toolbar">
        <div className="search grow">
          <Icon name="search" size={16} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search templates"
            aria-label="Search templates"
          />
        </div>
        <Segmented
          label="Show"
          value={show}
          onChange={setShow}
          options={[
            { value: 'all', label: 'All' },
            { value: 'published', label: 'Live' },
            { value: 'draft', label: 'Drafts' },
          ]}
        />
      </div>
      <Loaded state={state}>
        {() =>
          list.length ? (
            <div className="tgrid">
              {list.map((t) => (
                <Link key={t.id} to={`/app/templates/${t.id}`} className="tcard admin-tcard">
                  <div className="tcard-frame">
                    <TemplatePreview template={t} />
                  </div>
                  <div className="tcard-body">
                    <div className="row-between">
                      <h3>{t.name}</h3>
                      <Status value={t.status} />
                    </div>
                    <p className="faint">
                      {t.category} · {t.featured ? 'Featured · ' : ''}updated {ago(t.updatedAt)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="card">
              <Empty
                icon="layout"
                title="No templates here"
                action={
                  <Link to="/app/templates/new" className="btn btn-primary">
                    Make one
                  </Link>
                }
              />
            </div>
          )
        }
      </Loaded>
    </div>
  )
}

type Form = {
  name: string
  category: string
  summary: string
  description: string
  layout: Layout
  palette: Palette
  font: Template['font']
  features: string[]
  pages: string[]
  tags: string[]
  priceNote: string
  previewUrl: string
  status: Template['status']
  featured: boolean
  sort: number
}

const BLANK: Form = {
  name: '',
  category: '',
  summary: '',
  description: '',
  layout: 'landing',
  palette: PALETTE_PRESETS[0]!.palette,
  font: 'sans',
  features: [],
  pages: ['Home'],
  tags: [],
  priceNote: '',
  previewUrl: '',
  status: 'draft',
  featured: false,
  sort: 100,
}

const FEATURE_IDEAS = [
  'Contact form',
  'Click to call',
  'Map and directions',
  'Photo gallery',
  'Online ordering',
  'Booking requests',
  'Product catalog',
  'Search and filters',
  'Reviews section',
  'Menu with categories',
  'Opening hours',
  'Social links',
]
const PAGE_IDEAS = [
  'Home',
  'About',
  'Services',
  'Shop',
  'Menu',
  'Gallery',
  'Book',
  'Contact',
  'FAQ',
]
const CATEGORIES = [
  'Food & Drink',
  'Retail',
  'Beauty & Wellness',
  'Services',
  'Health',
  'Hospitality',
  'Education',
  'Creative',
  'Starter',
]

export function TemplateEditor() {
  const { id } = useParams()
  const isNew = id === 'new'
  const state = useLoad<{ templates: Template[] }>(isNew ? null : '/admin/templates')
  const existing = state.data?.templates.find((t) => t.id === id)
  useTitle(isNew ? 'New template' : (existing?.name ?? 'Template'))
  if (!isNew && !state.data) return <Loaded state={state}>{() => null}</Loaded>
  if (!isNew && !existing)
    return (
      <div className="app-page">
        <Back to="/app/templates" label="Templates" />
        <Empty icon="layout" title="Template not found" />
      </div>
    )
  return <Editor key={id} t={existing ?? null} />
}

function Editor({ t }: { t: Template | null }) {
  const navigate = useNavigate()
  const { toast, confirm } = useFeedback()
  const [f, setF] = useState<Form>(() =>
    t
      ? {
          name: t.name,
          category: t.category,
          summary: t.summary,
          description: t.description,
          layout: t.layout,
          palette: t.palette,
          font: t.font,
          features: t.features,
          pages: t.pages,
          tags: t.tags,
          priceNote: t.priceNote ?? '',
          previewUrl: t.previewUrl ?? '',
          status: t.status,
          featured: t.featured,
          sort: t.sort,
        }
      : BLANK,
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((old) => ({ ...old, [k]: v }))

  const save = async (status = f.status) => {
    setBusy(true)
    setErrors({})
    try {
      const body = {
        ...f,
        status,
        priceNote: f.priceNote || null,
        previewUrl: f.previewUrl || null,
      }
      if (t) await put(`/admin/templates/${t.id}`, body)
      else {
        const r = await post<{ id: string }>('/admin/templates', body)
        navigate(`/app/templates/${r.id}`, { replace: true })
      }
      set('status', status)
      toast(status === 'published' ? 'Saved and live in the store' : 'Saved')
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

  return (
    <div className="app-page wide-page">
      <Back to="/app/templates" label="Templates" />
      <PageHead
        title={t ? `Edit ${t.name}` : 'New template'}
        actions={
          <>
            {t && t.status === 'published' && (
              <a href={`/templates/${t.slug}`} target="_blank" rel="noreferrer" className="btn">
                <Icon name="external" size={15} />
                View in store
              </a>
            )}
            <button type="button" className="btn" disabled={busy} onClick={() => save('draft')}>
              Save as draft
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={() => save('published')}
            >
              {f.status === 'published' ? 'Save' : 'Publish'}
            </button>
          </>
        }
      />
      {errors.form && <p className="form-error">{errors.form}</p>}
      <div className="editor">
        <div className="stack editor-form">
          <section className="card card-pad stack">
            <h2 className="card-title">Basics</h2>
            <div className="form-grid">
              <Input
                label="Name"
                value={f.name}
                onChange={(e) => set('name', e.target.value)}
                error={errors.name}
                placeholder="e.g. Harbor"
              />
              <Field label="Category" error={errors.category}>
                <input
                  list="cat-list"
                  value={f.category}
                  onChange={(e) => set('category', e.target.value)}
                  placeholder="Food & Drink"
                  aria-label="Category"
                />
                <datalist id="cat-list">
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </Field>
              <Input
                label="Short description"
                value={f.summary}
                onChange={(e) => set('summary', e.target.value)}
                error={errors.summary}
                className="span-2"
                placeholder="One line. Shows on the card."
                maxLength={160}
              />
              <TextArea
                label="Full description"
                optional
                rows={4}
                value={f.description}
                onChange={(e) => set('description', e.target.value)}
                className="span-2"
              />
            </div>
          </section>
          <section className="card card-pad stack">
            <h2 className="card-title">Look</h2>
            <div className="field">
              <span className="label">Layout</span>
              <div className="layout-picks">
                {LAYOUT_OPTIONS.map((l) => (
                  <button
                    key={l.value}
                    type="button"
                    className={`layout-pick ${f.layout === l.value ? 'on' : ''}`}
                    onClick={() => set('layout', l.value)}
                    aria-pressed={f.layout === l.value}
                  >
                    <strong>{l.label}</strong>
                    <span className="faint">{l.hint}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <span className="label">Color presets</span>
              <div className="preset-row">
                {PALETTE_PRESETS.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    className="preset"
                    onClick={() => set('palette', p.palette)}
                    title={p.name}
                  >
                    {Object.values(p.palette).map((c, i) => (
                      <span key={i} style={{ background: c }} />
                    ))}
                    <em>{p.name}</em>
                  </button>
                ))}
              </div>
            </div>
            <div className="palette-edit">
              {(['bg', 'surface', 'text', 'accent'] as const).map((k) => (
                <label key={k} className="palette-field">
                  <input
                    type="color"
                    value={f.palette[k]}
                    onChange={(e) => set('palette', { ...f.palette, [k]: e.target.value })}
                  />
                  <span>
                    {k === 'bg'
                      ? 'Background'
                      : k === 'surface'
                        ? 'Cards'
                        : k === 'text'
                          ? 'Text'
                          : 'Accent'}
                    <code>{f.palette[k]}</code>
                  </span>
                </label>
              ))}
            </div>
            {errors['palette.bg'] && <p className="field-error">{errors['palette.bg']}</p>}
            <Segmented
              label="Font"
              value={f.font}
              onChange={(v) => set('font', v)}
              options={[
                { value: 'sans', label: 'Modern' },
                { value: 'serif', label: 'Classic' },
                { value: 'mono', label: 'Techy' },
              ]}
            />
          </section>
          <section className="card card-pad stack">
            <h2 className="card-title">What it includes</h2>
            <div className="field">
              <span className="label">Features</span>
              <Chips
                options={FEATURE_IDEAS}
                value={f.features}
                onChange={(v) => set('features', v)}
                allowCustom
                placeholder="Another feature"
              />
            </div>
            <div className="field">
              <span className="label">Pages</span>
              <Chips
                options={PAGE_IDEAS}
                value={f.pages}
                onChange={(v) => set('pages', v)}
                allowCustom
                placeholder="Another page"
              />
            </div>
            <div className="field">
              <span className="label">
                Search words{' '}
                <span className="optional">help people find it, e.g. “milk tea”, “barber”</span>
              </span>
              <Chips
                options={[]}
                value={f.tags}
                onChange={(v) => set('tags', v)}
                allowCustom
                placeholder="Add a word"
              />
            </div>
          </section>
          <section className="card card-pad stack">
            <h2 className="card-title">Store settings</h2>
            <div className="form-grid">
              <Input
                label="Price note"
                optional
                value={f.priceNote}
                onChange={(e) => set('priceNote', e.target.value)}
                placeholder="e.g. Starts at ₱8,000"
                hint="Leave empty to show no price."
              />
              <Input
                label="Live demo link"
                optional
                value={f.previewUrl}
                onChange={(e) => set('previewUrl', e.target.value)}
                placeholder="https://…"
                error={errors.previewUrl}
              />
              <Input
                label="Order"
                type="number"
                value={String(f.sort)}
                onChange={(e) => set('sort', Number(e.target.value) || 0)}
                hint="Lower shows first."
              />
              <Select
                label="Featured"
                value={f.featured ? 'yes' : 'no'}
                onChange={(e) => set('featured', e.target.value === 'yes')}
                options={[
                  { value: 'no', label: 'No' },
                  { value: 'yes', label: 'Yes, show on the home page' },
                ]}
              />
            </div>
          </section>
          {t && (
            <button
              type="button"
              className="btn btn-danger"
              onClick={async () => {
                if (
                  !(await confirm({
                    title: `Delete ${t.name}?`,
                    body: 'It disappears from the store and from people’s saved lists. Projects that used it keep their own copy of the design.',
                    confirm: 'Delete',
                    danger: true,
                  }))
                )
                  return
                await del(`/admin/templates/${t.id}`)
                toast('Template deleted')
                navigate('/app/templates')
              }}
            >
              Delete template
            </button>
          )}
        </div>
        <aside className="editor-preview">
          <div className="row-between">
            <span className="label">Live preview</span>
            <Status value={f.status} />
          </div>
          <div className="device device-desktop">
            <div className="device-screen editor-screen">
              <TemplatePreview
                template={{
                  name: f.name || 'Your business',
                  layout: f.layout,
                  palette: f.palette,
                  font: f.font,
                }}
                mode="full"
                interactive
              />
            </div>
          </div>
          <div className="editor-card-preview">
            <span className="label">Card in the store</span>
            <div className="tcard">
              <div className="tcard-frame">
                <TemplatePreview
                  template={{
                    name: f.name || 'Your business',
                    layout: f.layout,
                    palette: f.palette,
                    font: f.font,
                  }}
                />
              </div>
              <div className="tcard-body">
                <div className="row-between">
                  <h3>{f.name || 'Name'}</h3>
                  <span className="tag">{f.category || 'Category'}</span>
                </div>
                <p className="muted">{f.summary || 'Short description'}</p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

function Field({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <span className="label">{label}</span>
      {children}
      {error && <p className="field-error">{error}</p>}
    </div>
  )
}

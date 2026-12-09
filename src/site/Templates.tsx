import { useMemo } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useLoad, useTitle } from '../lib/hooks'
import { useAuth } from '../lib/auth'
import { del, put, errorText } from '../lib/api'
import type { Template } from '../lib/types'
import { Empty, Loaded, Segmented } from '../ui/bits'
import { Icon } from '../ui/Icon'
import { useFeedback } from '../ui/feedback'
import { LAYOUT_OPTIONS } from '../ui/TemplatePreview'
import { TemplateCard } from './TemplateCard'
import { Watermark } from './Watermark'

type Sort = 'featured' | 'az' | 'new'

export function useSaveTemplate(saved: string[], setSaved: (ids: string[]) => void) {
  const { user } = useAuth()
  const { toast } = useFeedback()
  const navigate = useNavigate()
  return async (t: Template) => {
    if (!user) {
      toast('Sign in to save templates to your account.', 'info')
      navigate(`/login?next=/templates/${t.slug}`)
      return
    }
    const was = saved.includes(t.id)
    setSaved(was ? saved.filter((id) => id !== t.id) : [...saved, t.id])
    try {
      if (was) await del(`/me/saved/${t.id}`)
      else await put(`/me/saved/${t.id}`)
      toast(was ? `Removed ${t.name} from saved` : `Saved ${t.name}. Find it on your account home.`)
    } catch (err) {
      setSaved(saved)
      toast(errorText(err), 'bad')
    }
  }
}

export function Templates() {
  useTitle('Templates')
  const state = useLoad<{ templates: Template[]; saved: string[] }>('/public/templates')
  const [params, setParams] = useSearchParams()
  const { user } = useAuth()
  const q = params.get('q') ?? ''
  const cat = params.get('category') ?? 'All'
  const layout = params.get('type') ?? 'any'
  const feature = params.get('feature') ?? ''
  const sort = (params.get('sort') as Sort) ?? 'featured'
  const savedOnly = params.get('saved') === '1'

  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(params)
    if (
      value === null ||
      value === '' ||
      value === 'All' ||
      value === 'any' ||
      (key === 'sort' && value === 'featured')
    )
      next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }

  const saved = useMemo(() => state.data?.saved ?? [], [state.data])
  const setSaved = (ids: string[]) => state.setData((d) => (d ? { ...d, saved: ids } : d))
  const toggleSave = useSaveTemplate(saved, setSaved)

  const all = useMemo(() => state.data?.templates ?? [], [state.data])
  const categories = useMemo(
    () => ['All', ...[...new Set(all.map((t) => t.category))].sort()],
    [all],
  )
  const features = useMemo(() => {
    const counts = new Map<string, number>()
    for (const t of all) for (const f of t.features) counts.set(f, (counts.get(f) ?? 0) + 1)
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 14)
      .map(([f]) => f)
  }, [all])

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const out = all.filter(
      (t) =>
        (cat === 'All' || t.category === cat) &&
        (layout === 'any' || t.layout === layout) &&
        (!feature || t.features.includes(feature)) &&
        (!savedOnly || saved.includes(t.id)) &&
        (!needle ||
          [t.name, t.category, t.summary, t.description, ...t.tags, ...t.features]
            .join(' ')
            .toLowerCase()
            .includes(needle)),
    )
    if (sort === 'az') out.sort((a, b) => a.name.localeCompare(b.name))
    if (sort === 'new') out.sort((a, b) => b.updatedAt - a.updatedAt)
    return out
  }, [all, q, cat, layout, feature, savedOnly, saved, sort])

  const filtered = q || cat !== 'All' || layout !== 'any' || feature || savedOnly

  return (
    <Watermark>
      <div className="wrap page">
        <header className="page-hero">
          <p className="kicker">Template store</p>
          <h1 className="display-sm">Find a starting point for your website</h1>
          <p className="section-lead">
            Every template is a live preview you can click around in. Pick one you like, then we
            make it yours: your colors, your pages, your features.
          </p>
        </header>

        <div className="store-bar">
          <div className="search grow">
            <Icon name="search" size={17} />
            <input
              type="search"
              value={q}
              onChange={(e) => set('q', e.target.value)}
              placeholder="Search by business, feature or style. Try “cafe” or “booking”"
              aria-label="Search templates"
            />
          </div>
          <select
            value={layout}
            onChange={(e) => set('type', e.target.value)}
            aria-label="Kind of website"
            className="store-select"
          >
            <option value="any">Any kind of site</option>
            {LAYOUT_OPTIONS.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => set('sort', e.target.value)}
            aria-label="Sort"
            className="store-select"
          >
            <option value="featured">Featured first</option>
            <option value="az">Name A to Z</option>
            <option value="new">Recently updated</option>
          </select>
        </div>

        <div className="chips store-cats" role="group" aria-label="Business type">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              className={`chip ${cat === c ? 'on' : ''}`}
              aria-pressed={cat === c}
              onClick={() => set('category', c)}
            >
              {c}
            </button>
          ))}
        </div>

        <details className="store-more">
          <summary>
            <Icon name="sliders" size={16} />
            Filter by feature {feature && <span className="pill pill-info">{feature}</span>}
          </summary>
          <div className="chips">
            {features.map((f) => (
              <button
                key={f}
                type="button"
                className={`chip ${feature === f ? 'on' : ''}`}
                aria-pressed={feature === f}
                onClick={() => set('feature', feature === f ? null : f)}
              >
                {f}
              </button>
            ))}
          </div>
        </details>

        <div className="row-between store-meta">
          <p className="muted" aria-live="polite">
            {state.data ? `${list.length} of ${all.length} templates` : 'Loading templates'}
          </p>
          <div className="row">
            {user && (
              <Segmented
                label="Show"
                value={savedOnly ? 'saved' : 'all'}
                onChange={(v) => set('saved', v === 'saved' ? '1' : null)}
                options={[
                  { value: 'all', label: 'All' },
                  { value: 'saved', label: `Saved (${saved.length})` },
                ]}
              />
            )}
            {filtered && (
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => setParams({}, { replace: true })}
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        <Loaded state={state}>
          {() =>
            list.length ? (
              <div className="tgrid">
                {list.map((t) => (
                  <TemplateCard key={t.id} t={t} saved={saved.includes(t.id)} onSave={toggleSave} />
                ))}
              </div>
            ) : (
              <Empty
                icon="search"
                title="Nothing matches that yet"
                action={
                  <div className="row" style={{ justifyContent: 'center' }}>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => setParams({}, { replace: true })}
                    >
                      Clear filters
                    </button>
                    <Link to="/contact" className="btn btn-primary">
                      Describe your own
                    </Link>
                  </div>
                }
              >
                You don’t need a template to work with us. Tell us what you have in mind and we’ll
                build it from scratch.
              </Empty>
            )
          }
        </Loaded>

        <div className="store-note card card-pad">
          <div>
            <h3>Don’t see your kind of business?</h3>
            <p className="muted">
              These are only starting points. Mix two templates, or skip them and tell us what you
              need.
            </p>
          </div>
          <Link to="/contact" className="btn btn-primary">
            Start a project
          </Link>
        </div>
      </div>
    </Watermark>
  )
}

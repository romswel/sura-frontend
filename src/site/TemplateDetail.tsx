import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useLoad, useTitle } from '../lib/hooks'
import type { Template } from '../lib/types'
import { Back, Loaded, Segmented } from '../ui/bits'
import { Icon } from '../ui/Icon'
import { TemplatePreview, LAYOUT_OPTIONS } from '../ui/TemplatePreview'
import { TemplateCard } from './TemplateCard'
import { useSaveTemplate } from './Templates'

type Device = 'desktop' | 'tablet' | 'phone'
const DEVICES: { value: Device; label: string; icon: 'monitor' | 'tablet' | 'phoneDevice' }[] = [
  { value: 'desktop', label: 'Desktop', icon: 'monitor' },
  { value: 'tablet', label: 'Tablet', icon: 'tablet' },
  { value: 'phone', label: 'Phone', icon: 'phoneDevice' },
]

export function DeviceFrame({ template, device }: { template: Template; device: Device }) {
  return (
    <div className={`device device-${device}`}>
      <div className="device-bar" aria-hidden="true">
        <span />
        <span />
        <span />
        <em>{template.name.toLowerCase().replace(/\s+/g, '')}.com</em>
      </div>
      <div className="device-screen">
        <TemplatePreview template={template} mode="full" interactive />
      </div>
    </div>
  )
}

export function TemplateDetail() {
  const { slug } = useParams()
  const state = useLoad<{ template: Template; related: Template[]; saved: boolean }>(
    `/public/templates/${slug}`,
  )
  const [device, setDevice] = useState<Device>('desktop')
  useTitle(state.data?.template.name ?? 'Template')
  const saved = state.data?.saved ? [state.data.template.id] : []
  const save = useSaveTemplate(saved, (ids) =>
    state.setData((d) => (d ? { ...d, saved: ids.length > 0 } : d)),
  )

  return (
    <div className="wrap page">
      <Back to="/templates" label="All templates" />
      <Loaded state={state}>
        {({ template: t, related }) => (
          <>
            <div className="tdetail">
              <div className="tdetail-preview">
                <div className="row-between tdetail-toolbar">
                  <Segmented
                    label="Preview size"
                    value={device}
                    onChange={setDevice}
                    options={DEVICES}
                  />
                  <Link to={`/templates/${t.slug}/preview`} className="btn btn-sm">
                    <Icon name="external" size={15} />
                    Full screen
                  </Link>
                </div>
                <DeviceFrame template={t} device={device} />
                <p className="faint tdetail-note">
                  Sample content. Click around: the tabs, filters and buttons work.
                </p>
              </div>
              <aside className="tdetail-info">
                <p className="kicker">{t.category}</p>
                <h1>{t.name}</h1>
                <p className="tdetail-summary">{t.summary}</p>
                {t.description && <p className="muted">{t.description}</p>}
                <div className="row">
                  <Link to={`/contact?template=${t.slug}`} className="btn btn-primary btn-lg grow">
                    Start with this template
                  </Link>
                  <button
                    type="button"
                    className={`btn btn-lg ${saved.length ? 'on' : ''}`}
                    onClick={() => save(t)}
                    aria-pressed={saved.length > 0}
                  >
                    <Icon name="bookmark" size={17} />
                    {saved.length ? 'Saved' : 'Save'}
                  </button>
                </div>
                {t.previewUrl && (
                  <a className="btn btn-block" href={t.previewUrl} target="_blank" rel="noreferrer">
                    <Icon name="globe" size={16} />
                    Open the live demo
                  </a>
                )}
                <dl className="tdetail-facts">
                  <div>
                    <dt>Kind of site</dt>
                    <dd>{LAYOUT_OPTIONS.find((l) => l.value === t.layout)?.label}</dd>
                  </div>
                  {t.priceNote && (
                    <div>
                      <dt>Price</dt>
                      <dd>{t.priceNote}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Colors</dt>
                    <dd className="row">
                      {Object.values(t.palette).map((c, i) => (
                        <span key={i} className="swatch" style={{ background: c }} title={c} />
                      ))}
                    </dd>
                  </div>
                </dl>
                <div>
                  <h3 className="mini-head">What it comes with</h3>
                  <ul className="ticks">
                    {t.features.map((f) => (
                      <li key={f}>
                        <Icon name="check" size={15} />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
                {t.pages.length > 0 && (
                  <div>
                    <h3 className="mini-head">Pages</h3>
                    <div className="chips">
                      {t.pages.map((p) => (
                        <span key={p} className="tag">
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                <p className="form-note">
                  Everything here can change. Colors, pages, features and wording are all decided
                  with you.
                </p>
              </aside>
            </div>
            {related.length > 0 && (
              <section className="section">
                <h2 className="mini-title">Similar templates</h2>
                <div className="tgrid">
                  {related.map((r) => (
                    <TemplateCard key={r.id} t={r} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </Loaded>
    </div>
  )
}

/** Full-window preview with a slim toolbar. */
export function TemplateFullPreview() {
  const { slug } = useParams()
  const state = useLoad<{ template: Template }>(`/public/templates/${slug}`)
  const [device, setDevice] = useState<Device>('desktop')
  useTitle(state.data ? `${state.data.template.name} preview` : 'Preview')
  return (
    <div className="fullpreview">
      <div className="fullpreview-bar">
        <Link to={`/templates/${slug}`} className="btn btn-sm btn-ghost">
          <Icon name="arrow-left" size={15} />
          <span className="hide-sm">Back</span>
        </Link>
        <strong className="grow fullpreview-name">{state.data?.template.name}</strong>
        <Segmented label="Preview size" value={device} onChange={setDevice} options={DEVICES} />
        <Link to={`/contact?template=${slug}`} className="btn btn-sm btn-primary">
          <span className="hide-sm">Start with this</span>
          <Icon name="arrow-right" size={15} />
        </Link>
      </div>
      <div className="fullpreview-stage">
        <Loaded state={state}>
          {({ template }) => <DeviceFrame template={template} device={device} />}
        </Loaded>
      </div>
    </div>
  )
}

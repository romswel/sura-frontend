import { useEffect, useState } from 'react'
import { useAuth } from '../lib/auth'
import { del, patch, post, errorText } from '../lib/api'
import { ago, dateShort, money } from '../lib/format'
import type { Approval, ProjectLink, Quote, ScopeItem, VaultItem } from '../lib/types'
import {
  CopyButton,
  Empty,
  Input,
  Segmented,
  Select,
  Status,
  STATUS_LABEL,
  TextArea,
} from '../ui/bits'
import { Dialog } from '../ui/Dialog'
import { Icon, type IconName } from '../ui/Icon'
import { useFeedback } from '../ui/feedback'
import { TemplatePreview } from '../ui/TemplatePreview'
import { useSite } from '../site/Layout'
import type { TabProps } from './Project'

const AREAS: { value: ScopeItem['area']; label: string }[] = [
  { value: 'page', label: 'Pages' },
  { value: 'feature', label: 'Features' },
  { value: 'design', label: 'Design' },
  { value: 'content', label: 'Content' },
  { value: 'other', label: 'Other' },
]
const SCOPE_STATUS: ScopeItem['status'][] = [
  'requested',
  'agreed',
  'in_progress',
  'done',
  'declined',
]

// ---- Scope ------------------------------------------------------------------------------

export function Scope({ b, reload }: TabProps) {
  const { user } = useAuth()
  const { toast, confirm } = useFeedback()
  const staff = b.viewer.staff
  const [f, setF] = useState({ title: '', detail: '', area: 'feature' as ScopeItem['area'] })
  const [busy, setBusy] = useState(false)
  const base = `/projects/${b.project.id}/scope`
  const done = b.scope.filter((s) => s.status === 'done').length
  const counted = b.scope.filter((s) => s.status !== 'declined').length

  const add = async () => {
    setBusy(true)
    try {
      await post(base, f)
      setF({ title: '', detail: '', area: f.area })
      reload()
      toast(staff ? 'Added to the scope' : 'Request sent. The team will answer here.')
    } catch (err) {
      toast(errorText(err), 'bad')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="two-col">
      <div className="stack">
        <div className="row-between">
          <p className="muted">
            {done} of {counted} done.{' '}
            {staff
              ? 'Clients can request items; you decide what’s agreed.'
              : 'Ask for anything. The team will agree, discuss in chat, or explain why not.'}
          </p>
        </div>
        {AREAS.map((a) => {
          const items = b.scope.filter((s) => s.area === a.value)
          if (!items.length) return null
          return (
            <section key={a.value} className="card">
              <div className="card-head">
                <h2>{a.label}</h2>
                <span className="faint">{items.length}</span>
              </div>
              <ul className="scope-list">
                {items.map((s) => {
                  const own = s.requestedBy === user!.id && s.status === 'requested'
                  return (
                    <li key={s.id} className={`scope-${s.status}`}>
                      <span className="scope-check">
                        {s.status === 'done' ? <Icon name="check" size={13} /> : null}
                      </span>
                      <div className="grow">
                        <p className="scope-title">{s.title}</p>
                        {s.detail && <p className="muted pre scope-detail">{s.detail}</p>}
                        {s.status === 'requested' && s.requestedByName && (
                          <p className="faint">
                            Asked by {s.requestedByName} · {ago(s.createdAt)}
                          </p>
                        )}
                      </div>
                      {staff ? (
                        <select
                          className="mini-select"
                          value={s.status}
                          aria-label={`Status of ${s.title}`}
                          onChange={async (e) => {
                            await patch(`${base}/${s.id}`, { status: e.target.value })
                            reload()
                          }}
                        >
                          {SCOPE_STATUS.map((st) => (
                            <option key={st} value={st}>
                              {STATUS_LABEL[st]}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <Status value={s.status} />
                      )}
                      {(staff || own) && (
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={`Remove ${s.title}`}
                          onClick={async () => {
                            if (
                              !(await confirm({
                                title: `Remove “${s.title}”?`,
                                confirm: 'Remove',
                                danger: true,
                              }))
                            )
                              return
                            await del(`${base}/${s.id}`)
                            reload()
                          }}
                        >
                          <Icon name="trash" size={15} />
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
        {!b.scope.length && (
          <div className="card">
            <Empty icon="list" title="No scope yet">
              The list of pages and features for this website goes here.
            </Empty>
          </div>
        )}
      </div>
      <section className="card card-pad stack side-sticky">
        <h2 className="card-title">{staff ? 'Add to the scope' : 'Ask for something'}</h2>
        <Segmented
          label="Area"
          value={f.area}
          onChange={(v) => setF({ ...f, area: v })}
          options={AREAS.map((a) => ({ value: a.value, label: a.label }))}
        />
        <Input
          label={staff ? 'Item' : 'What would you like?'}
          value={f.title}
          onChange={(e) => setF({ ...f, title: e.target.value })}
          placeholder={
            f.area === 'page' ? 'e.g. A page for our branches' : 'e.g. Customers can book a table'
          }
        />
        <TextArea
          label="Details"
          optional
          rows={3}
          value={f.detail}
          onChange={(e) => setF({ ...f, detail: e.target.value })}
        />
        <button
          type="button"
          className="btn btn-primary"
          disabled={!f.title.trim() || busy}
          onClick={add}
        >
          {staff ? 'Add' : 'Send request'}
        </button>
      </section>
    </div>
  )
}

// ---- Design -----------------------------------------------------------------------------

export function DesignTab({ b, reload }: TabProps) {
  const { toast } = useFeedback()
  const staff = b.viewer.staff
  const d = b.project.design
  const [edit, setEdit] = useState(false)
  const [mine, setMine] = useState(d.clientNotes ?? '')
  const [f, setF] = useState({
    palette: d.palette ?? [],
    fonts: d.fonts ?? '',
    style: d.style ?? '',
    notes: d.notes ?? '',
    references: (d.references ?? []).join('\n'),
  })
  const save = async (body: Record<string, unknown>, msg: string) => {
    try {
      await patch(`/projects/${b.project.id}`, { design: body })
      reload()
      toast(msg)
      setEdit(false)
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }
  return (
    <div className="two-col">
      <div className="stack">
        <section className="card card-pad stack">
          <div className="row-between">
            <h2 className="card-title">Design direction</h2>
            {staff && (
              <button type="button" className="btn btn-sm" onClick={() => setEdit(true)}>
                <Icon name="edit" size={14} />
                Edit
              </button>
            )}
          </div>
          {d.palette?.length ? (
            <div className="palette-row">
              {d.palette.map((c) => (
                <div key={c} className="palette-chip">
                  <span style={{ background: c }} />
                  <code>{c}</code>
                </div>
              ))}
            </div>
          ) : (
            <p className="faint">No colors chosen yet.</p>
          )}
          <dl className="facts">
            {d.style && (
              <div>
                <dt>Style</dt>
                <dd>{d.style}</dd>
              </div>
            )}
            {d.fonts && (
              <div>
                <dt>Fonts</dt>
                <dd>{d.fonts}</dd>
              </div>
            )}
          </dl>
          {d.notes && <p className="pre muted">{d.notes}</p>}
          {d.references?.length ? (
            <div className="stack-sm">
              <p className="label">Examples we’re looking at</p>
              {d.references.map((r) => (
                <a
                  key={r}
                  className="text-link break"
                  href={r.startsWith('http') ? r : `https://${r}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {r}
                </a>
              ))}
            </div>
          ) : null}
        </section>
        {b.template && (
          <section className="card">
            <div className="card-head">
              <h2>Starting template: {b.template.name}</h2>
            </div>
            <div className="card-body">
              <div className="design-template">
                <TemplatePreview template={b.template} />
              </div>
            </div>
          </section>
        )}
      </div>
      <section className="card card-pad stack-sm side-sticky">
        <h2 className="card-title">{staff ? 'Client’s notes' : 'Your notes on the design'}</h2>
        {staff ? (
          d.clientNotes ? (
            <p className="pre muted">{d.clientNotes}</p>
          ) : (
            <p className="faint">Nothing from the client yet.</p>
          )
        ) : (
          <>
            <p className="muted">
              Colors you love or hate, a logo you have, the feeling you want. Anything helps.
            </p>
            <TextArea
              label="Notes"
              rows={7}
              value={mine}
              onChange={(e) => setMine(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => save({ clientNotes: mine }, 'Saved. The team got a notification.')}
            >
              Save notes
            </button>
          </>
        )}
      </section>
      <Dialog
        open={edit}
        onClose={() => setEdit(false)}
        title="Design direction"
        wide
        footer={
          <>
            <button type="button" className="btn" onClick={() => setEdit(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() =>
                save(
                  {
                    ...f,
                    references: f.references
                      .split('\n')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  },
                  'Design updated',
                )
              }
            >
              Save
            </button>
          </>
        }
      >
        <div className="stack">
          <div className="field">
            <span className="label">Colors</span>
            <div className="row">
              {f.palette.map((c, i) => (
                <span key={i} className="color-pick">
                  <input
                    type="color"
                    value={c}
                    onChange={(e) =>
                      setF({
                        ...f,
                        palette: f.palette.map((x, j) => (j === i ? e.target.value : x)),
                      })
                    }
                    aria-label={`Color ${i + 1}`}
                  />
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Remove color"
                    onClick={() => setF({ ...f, palette: f.palette.filter((_, j) => j !== i) })}
                  >
                    <Icon name="x" size={14} />
                  </button>
                </span>
              ))}
              {f.palette.length < 8 && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setF({ ...f, palette: [...f.palette, '#888888'] })}
                >
                  <Icon name="plus" size={14} />
                  Add color
                </button>
              )}
            </div>
          </div>
          <div className="form-grid">
            <Input
              label="Style"
              value={f.style}
              onChange={(e) => setF({ ...f, style: e.target.value })}
              placeholder="Warm, clean, a little playful"
            />
            <Input
              label="Fonts"
              value={f.fonts}
              onChange={(e) => setF({ ...f, fonts: e.target.value })}
              placeholder="Headings: …, body: …"
            />
          </div>
          <TextArea
            label="Notes"
            rows={4}
            value={f.notes}
            onChange={(e) => setF({ ...f, notes: e.target.value })}
          />
          <TextArea
            label="Example websites"
            rows={3}
            value={f.references}
            onChange={(e) => setF({ ...f, references: e.target.value })}
            hint="One link per line."
          />
        </div>
      </Dialog>
    </div>
  )
}

// ---- Preview ----------------------------------------------------------------------------

export function PreviewTab({ b }: TabProps) {
  const [device, setDevice] = useState<'desktop' | 'tablet' | 'phone'>('desktop')
  const [key, setKey] = useState(0)
  const url = b.project.previewUrl
  if (!url)
    return (
      <div className="stack">
        <div className="card">
          <Empty icon="monitor" title="No preview yet">
            {b.viewer.staff
              ? 'Add a preview link from Overview → Edit project. The client gets a notification.'
              : 'When the first version is ready, you’ll be able to open it right here, on your phone or computer.'}
          </Empty>
        </div>
        {b.template && (
          <section className="card">
            <div className="card-head">
              <h2>Starting point: {b.template.name}</h2>
            </div>
            <div className="card-body">
              <div className={`device device-desktop`}>
                <div className="device-screen">
                  <TemplatePreview template={b.template} mode="full" interactive />
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    )
  return (
    <div className="stack">
      <div className="row-between">
        <Segmented
          label="Screen size"
          value={device}
          onChange={setDevice}
          options={[
            { value: 'desktop', label: 'Desktop', icon: 'monitor' },
            { value: 'tablet', label: 'Tablet', icon: 'tablet' },
            { value: 'phone', label: 'Phone', icon: 'phoneDevice' },
          ]}
        />
        <div className="row">
          <button type="button" className="btn btn-sm" onClick={() => setKey((k) => k + 1)}>
            <Icon name="refresh" size={15} />
            Reload
          </button>
          <a href={url} target="_blank" rel="noreferrer" className="btn btn-sm btn-primary">
            <Icon name="external" size={15} />
            Open in new tab
          </a>
        </div>
      </div>
      <div className={`device device-${device}`}>
        <div className="device-bar">
          <span />
          <span />
          <span />
          <em>{url.replace(/^https?:\/\//, '').replace(/\/$/, '')}</em>
        </div>
        <iframe
          key={key}
          className="preview-frame"
          src={url}
          title="Website preview"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          referrerPolicy="no-referrer"
          loading="lazy"
        />
      </div>
      <p className="faint">
        If the preview stays blank, the site may not allow being shown inside another page. Use
        “Open in new tab”.
      </p>
    </div>
  )
}

// ---- Approvals --------------------------------------------------------------------------

export function Approvals({ b, reload }: TabProps) {
  const staff = b.viewer.staff
  const { toast, confirm } = useFeedback()
  const [ask, setAsk] = useState(false)
  const [f, setF] = useState({ title: '', detail: '', link: '' })
  const [answer, setAnswer] = useState<{ a: Approval; status: 'approved' | 'changes' } | null>(null)
  const [response, setResponse] = useState('')
  const base = `/projects/${b.project.id}/approvals`

  const respond = async () => {
    if (!answer) return
    try {
      await patch(`${base}/${answer.a.id}`, {
        status: answer.status,
        response: response || undefined,
      })
      setAnswer(null)
      setResponse('')
      reload()
      toast(
        answer.status === 'approved' ? 'Approved. Thank you!' : 'Sent. The team will work on it.',
      )
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }

  return (
    <div className="stack">
      <div className="row-between">
        <p className="muted">
          {staff
            ? 'Ask the client to sign off on designs, content or launch. They answer from here.'
            : 'When the team needs your go-ahead, it shows up here.'}
        </p>
        {staff && (
          <button type="button" className="btn btn-primary" onClick={() => setAsk(true)}>
            <Icon name="plus" size={15} />
            Ask for approval
          </button>
        )}
      </div>
      {b.approvals.length ? (
        b.approvals.map((a) => (
          <article key={a.id} className={`card card-pad approval approval-${a.status}`}>
            <div className="row-between">
              <h3>{a.title}</h3>
              <Status value={a.status} />
            </div>
            {a.detail && <p className="muted pre">{a.detail}</p>}
            {a.link && (
              <a
                href={a.link}
                target="_blank"
                rel="noreferrer"
                className="btn btn-sm approval-link"
              >
                <Icon name="external" size={14} />
                Open what to review
              </a>
            )}
            <p className="faint">
              Asked by {a.requestedByName ?? 'the team'} · {ago(a.createdAt)}
            </p>
            {a.status !== 'pending' && (
              <div className="approval-answer">
                <strong>
                  {a.respondedByName}{' '}
                  {a.status === 'approved' ? 'approved this' : 'asked for changes'}
                </strong>
                {a.respondedAt && <span className="faint"> · {ago(a.respondedAt)}</span>}
                {a.response && <p className="pre">{a.response}</p>}
              </div>
            )}
            <div className="row">
              {!staff && a.status === 'pending' && (
                <>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setAnswer({ a, status: 'approved' })}
                  >
                    <Icon name="check" size={15} />
                    Approve
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setAnswer({ a, status: 'changes' })}
                  >
                    Ask for changes
                  </button>
                </>
              )}
              {staff && a.status !== 'pending' && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={async () => {
                    await patch(`${base}/${a.id}`, {})
                    reload()
                  }}
                >
                  Ask again
                </button>
              )}
              {staff && (
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  onClick={async () => {
                    if (
                      !(await confirm({
                        title: 'Remove this approval request?',
                        confirm: 'Remove',
                        danger: true,
                      }))
                    )
                      return
                    await del(`${base}/${a.id}`)
                    reload()
                  }}
                >
                  Remove
                </button>
              )}
            </div>
          </article>
        ))
      ) : (
        <div className="card">
          <Empty icon="check" title="Nothing to approve yet" />
        </div>
      )}
      <Dialog
        open={ask}
        onClose={() => setAsk(false)}
        title="Ask the client to approve"
        footer={
          <button
            type="button"
            className="btn btn-primary"
            disabled={!f.title.trim()}
            onClick={async () => {
              try {
                await post(base, { ...f, link: f.link || null })
                setAsk(false)
                setF({ title: '', detail: '', link: '' })
                reload()
                toast('Sent. The client got a notification.')
              } catch (err) {
                toast(errorText(err), 'bad')
              }
            }}
          >
            Send to client
          </button>
        }
      >
        <div className="stack">
          <Input
            label="What should they approve?"
            value={f.title}
            onChange={(e) => setF({ ...f, title: e.target.value })}
            placeholder="Homepage design"
          />
          <TextArea
            label="Details"
            optional
            rows={3}
            value={f.detail}
            onChange={(e) => setF({ ...f, detail: e.target.value })}
          />
          <Input
            label="Link"
            optional
            value={f.link}
            onChange={(e) => setF({ ...f, link: e.target.value })}
            placeholder="Figma, Google Drive, preview page…"
          />
        </div>
      </Dialog>
      <Dialog
        open={Boolean(answer)}
        onClose={() => setAnswer(null)}
        title={
          answer?.status === 'approved' ? `Approve “${answer?.a.title}”?` : 'What should we change?'
        }
        footer={
          <>
            <button type="button" className="btn" onClick={() => setAnswer(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={answer?.status === 'changes' && !response.trim()}
              onClick={respond}
            >
              {answer?.status === 'approved' ? 'Approve' : 'Send'}
            </button>
          </>
        }
      >
        <TextArea
          label={answer?.status === 'approved' ? 'Comment' : 'Changes'}
          optional={answer?.status === 'approved'}
          rows={4}
          value={response}
          onChange={(e) => setResponse(e.target.value)}
        />
      </Dialog>
    </div>
  )
}

// ---- Files & links ----------------------------------------------------------------------

const LINK_KINDS: { value: ProjectLink['kind']; label: string; icon: IconName }[] = [
  { value: 'design', label: 'Design', icon: 'palette' },
  { value: 'document', label: 'Document', icon: 'file' },
  { value: 'asset', label: 'Photos & assets', icon: 'folder' },
  { value: 'preview', label: 'Preview', icon: 'monitor' },
  { value: 'other', label: 'Other', icon: 'link' },
]

export function Files({ b, reload }: TabProps) {
  const { user } = useAuth()
  const { toast, confirm } = useFeedback()
  const staff = b.viewer.staff
  const [f, setF] = useState({
    title: '',
    url: '',
    kind: 'other' as ProjectLink['kind'],
    visibility: 'client' as ProjectLink['visibility'],
  })
  const add = async () => {
    try {
      await post(`/projects/${b.project.id}/links`, f)
      setF({ title: '', url: '', kind: f.kind, visibility: f.visibility })
      reload()
      toast('Link added')
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }
  return (
    <div className="two-col">
      <section className="card">
        <div className="card-head">
          <h2>Files & links</h2>
          <span className="faint">{b.links.length}</span>
        </div>
        {b.links.length ? (
          <div className="list">
            {b.links.map((l) => {
              const kind = LINK_KINDS.find((k) => k.value === l.kind) ?? LINK_KINDS[4]!
              return (
                <div key={l.id} className="list-item">
                  <span className="chat-icon">
                    <Icon name={kind.icon} size={17} />
                  </span>
                  <a href={l.url} target="_blank" rel="noreferrer" className="grow">
                    <span className="list-title">{l.title}</span>
                    <br />
                    <span className="list-sub break">
                      {new URL(l.url).hostname} · {l.addedByName ?? 'someone'} · {ago(l.createdAt)}
                    </span>
                  </a>
                  {staff && l.visibility === 'team' && <span className="tag">Team only</span>}
                  {(staff || l.addedBy === user!.id) && (
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Remove ${l.title}`}
                      onClick={async () => {
                        if (
                          !(await confirm({
                            title: `Remove “${l.title}”?`,
                            confirm: 'Remove',
                            danger: true,
                          }))
                        )
                          return
                        await del(`/projects/${b.project.id}/links/${l.id}`)
                        reload()
                      }}
                    >
                      <Icon name="trash" size={15} />
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        ) : (
          <Empty icon="link" title="No files yet">
            Share Google Drive folders, photos, documents or design links here.
          </Empty>
        )}
      </section>
      <section className="card card-pad stack side-sticky">
        <h2 className="card-title">Add a link</h2>
        <p className="muted">
          Upload your files to Google Drive, Dropbox or similar, then paste the share link here.
        </p>
        <Input
          label="Name"
          value={f.title}
          onChange={(e) => setF({ ...f, title: e.target.value })}
          placeholder="Product photos"
        />
        <Input
          label="Link"
          value={f.url}
          onChange={(e) => setF({ ...f, url: e.target.value })}
          placeholder="https://drive.google.com/…"
        />
        <Select
          label="Kind"
          value={f.kind}
          onChange={(e) => setF({ ...f, kind: e.target.value as ProjectLink['kind'] })}
          options={LINK_KINDS.map((k) => ({ value: k.value, label: k.label }))}
        />
        {staff && (
          <Select
            label="Who can see it"
            value={f.visibility}
            onChange={(e) =>
              setF({ ...f, visibility: e.target.value as ProjectLink['visibility'] })
            }
            options={[
              { value: 'client', label: 'Client and team' },
              { value: 'team', label: 'Team only' },
            ]}
          />
        )}
        <button
          type="button"
          className="btn btn-primary"
          disabled={!f.title.trim() || !f.url.trim()}
          onClick={add}
        >
          Add link
        </button>
      </section>
    </div>
  )
}

// ---- Logins vault -----------------------------------------------------------------------

function VaultRow({ item, b, reload, onEdit }: TabProps & { item: VaultItem; onEdit: () => void }) {
  const { user } = useAuth()
  const { toast, confirm } = useFeedback()
  const [shown, setShown] = useState<{ secret: string | null; notes: string | null } | null>(null)
  useEffect(() => {
    if (!shown) return
    const t = window.setTimeout(() => setShown(null), 30_000)
    return () => window.clearTimeout(t)
  }, [shown])
  const reveal = async () => {
    try {
      setShown(await post(`/projects/${b.project.id}/vault/${item.id}/reveal`))
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }
  return (
    <article className="vault-item card card-pad">
      <div className="row-between">
        <div className="row">
          <span className="chat-icon">
            <Icon name="key" size={17} />
          </span>
          <div>
            <h3>{item.label}</h3>
            {item.url && (
              <a href={item.url} target="_blank" rel="noreferrer" className="faint break">
                {item.url.replace(/^https?:\/\//, '')}
              </a>
            )}
          </div>
        </div>
        <div className="row">
          {b.viewer.staff && (
            <span className="tag">
              {item.visibility === 'team' ? 'Team only' : 'Shared with client'}
            </span>
          )}
          {(b.viewer.staff || item.createdBy === user!.id) && (
            <>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Edit ${item.label}`}
                onClick={onEdit}
              >
                <Icon name="edit" size={15} />
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Delete ${item.label}`}
                onClick={async () => {
                  if (
                    !(await confirm({
                      title: `Delete the ${item.label} login?`,
                      body: 'The saved password goes with it.',
                      confirm: 'Delete',
                      danger: true,
                    }))
                  )
                    return
                  await del(`/projects/${b.project.id}/vault/${item.id}`)
                  reload()
                }}
              >
                <Icon name="trash" size={15} />
              </button>
            </>
          )}
        </div>
      </div>
      <dl className="vault-fields">
        {item.username && (
          <div>
            <dt>Username</dt>
            <dd>
              <code>{item.username}</code>
              <CopyButton text={item.username} />
            </dd>
          </div>
        )}
        {item.hasSecret && (
          <div>
            <dt>Password</dt>
            <dd>
              <code>{shown?.secret ?? '••••••••••'}</code>
              {shown?.secret ? (
                <CopyButton
                  text={shown.secret}
                  onCopied={() => toast('Copied. Paste it somewhere safe.', 'info')}
                />
              ) : (
                <button type="button" className="btn btn-sm" onClick={reveal}>
                  <Icon name="eye" size={14} />
                  Show
                </button>
              )}
            </dd>
          </div>
        )}
      </dl>
      {item.hasNotes &&
        (shown ? (
          shown.notes && <p className="pre muted vault-notes">{shown.notes}</p>
        ) : (
          <p className="faint">Has private notes. Show the password to see them.</p>
        ))}
      <p className="faint">
        Added by {item.createdByName ?? 'someone'} · updated {dateShort(item.updatedAt)}
        {shown && ' · hides again in 30 seconds'}
      </p>
    </article>
  )
}

export function Vault({ b, reload }: TabProps) {
  const { toast } = useFeedback()
  const staff = b.viewer.staff
  const [editing, setEditing] = useState<VaultItem | 'new' | null>(null)
  const [f, setF] = useState({
    label: '',
    url: '',
    username: '',
    secret: '',
    notes: '',
    visibility: 'team' as VaultItem['visibility'],
  })
  const open = (item: VaultItem | 'new') => {
    setEditing(item)
    setF(
      item === 'new'
        ? {
            label: '',
            url: '',
            username: '',
            secret: '',
            notes: '',
            visibility: staff ? 'team' : 'client',
          }
        : {
            label: item.label,
            url: item.url ?? '',
            username: item.username ?? '',
            secret: '',
            notes: '',
            visibility: item.visibility,
          },
    )
  }
  const save = async () => {
    try {
      if (editing === 'new')
        await post(`/projects/${b.project.id}/vault`, { ...f, url: f.url || null })
      else if (editing) {
        const body: Record<string, unknown> = {
          label: f.label,
          url: f.url || null,
          username: f.username,
          visibility: f.visibility,
        }
        if (f.secret) body.secret = f.secret
        if (f.notes) body.notes = f.notes
        await patch(`/projects/${b.project.id}/vault/${editing.id}`, body)
      }
      setEditing(null)
      reload()
      toast('Saved')
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }
  if (!b.vaultReady)
    return (
      <div className="card">
        <Empty icon="lock" title="The logins vault isn’t switched on yet">
          {staff
            ? 'An owner needs to set VAULT_KEY on the server. See the setup guide.'
            : 'The team is still setting this up.'}
        </Empty>
      </div>
    )
  return (
    <div className="stack">
      <div className="callout callout-info">
        <Icon name="shield" size={18} />
        <span className="grow">
          Passwords here are encrypted. Every time someone opens one, it’s recorded.{' '}
          {staff
            ? ''
            : 'Share your domain, hosting or social logins with the team here instead of in chat.'}
        </span>
        <button type="button" className="btn btn-sm btn-primary" onClick={() => open('new')}>
          <Icon name="plus" size={14} />
          {staff ? 'Add login' : 'Share a login'}
        </button>
      </div>
      {b.vault.length ? (
        <div className="vault-grid">
          {b.vault.map((v) => (
            <VaultRow key={v.id} item={v} b={b} reload={reload} onEdit={() => open(v)} />
          ))}
        </div>
      ) : (
        <div className="card">
          <Empty icon="key" title="No logins saved">
            Domain, hosting, email, social media, payment accounts: keep them all here so nobody
            loses them.
          </Empty>
        </div>
      )}
      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Save a login' : 'Edit login'}
        footer={
          <>
            <button type="button" className="btn" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!f.label.trim()}
              onClick={save}
            >
              Save
            </button>
          </>
        }
      >
        <div className="stack">
          <Input
            label="What is it?"
            value={f.label}
            onChange={(e) => setF({ ...f, label: e.target.value })}
            placeholder="Domain registrar, Hosting, Facebook page…"
          />
          <Input
            label="Sign-in page"
            optional
            value={f.url}
            onChange={(e) => setF({ ...f, url: e.target.value })}
            placeholder="https://…"
          />
          <Input
            label="Username or email"
            optional
            value={f.username}
            onChange={(e) => setF({ ...f, username: e.target.value })}
            autoComplete="off"
          />
          <Input
            label="Password"
            optional
            type="password"
            value={f.secret}
            onChange={(e) => setF({ ...f, secret: e.target.value })}
            autoComplete="new-password"
            hint={editing !== 'new' ? 'Leave empty to keep the current one.' : undefined}
          />
          <TextArea
            label="Notes"
            optional
            rows={3}
            value={f.notes}
            onChange={(e) => setF({ ...f, notes: e.target.value })}
            hint={
              editing !== 'new'
                ? 'Leave empty to keep the current notes. Encrypted too.'
                : 'Recovery codes, PINs, security questions. Encrypted too.'
            }
          />
          {staff && (
            <Select
              label="Who can see it"
              value={f.visibility}
              onChange={(e) =>
                setF({ ...f, visibility: e.target.value as VaultItem['visibility'] })
              }
              options={[
                { value: 'team', label: 'Team only' },
                { value: 'client', label: 'Client and team' },
              ]}
            />
          )}
        </div>
      </Dialog>
    </div>
  )
}

// ---- Quotes & payments ------------------------------------------------------------------

type Line = { label: string; qty: number; amount: number }

export function Billing({ b, reload }: TabProps) {
  const { settings } = useSite()
  const { toast, confirm } = useFeedback()
  const staff = b.viewer.staff
  const [editing, setEditing] = useState<Quote | 'new' | null>(null)
  const [f, setF] = useState<{ title: string; items: Line[]; dueDate: string; note: string }>({
    title: '',
    items: [],
    dueDate: '',
    note: '',
  })
  const currency = settings?.site.currency ?? 'PHP'
  const base = `/projects/${b.project.id}/quotes`

  const open = (q: Quote | 'new') => {
    setEditing(q)
    setF(
      q === 'new'
        ? {
            title: 'Website',
            items: [{ label: 'Design and build', qty: 1, amount: 0 }],
            dueDate: '',
            note: '',
          }
        : { title: q.title, items: q.items, dueDate: q.dueDate ?? '', note: q.note },
    )
  }
  const save = async () => {
    try {
      const body = { ...f, dueDate: f.dueDate || null }
      if (editing === 'new') await post(base, body)
      else if (editing) await patch(`${base}/${editing.id}`, body)
      setEditing(null)
      reload()
      toast('Quote saved')
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }
  const setStatus = async (q: Quote, status: Quote['status'], ask?: string) => {
    if (ask && !(await confirm({ title: ask, confirm: 'Yes' }))) return
    try {
      await patch(`${base}/${q.id}`, { status })
      reload()
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }
  const total = f.items.reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.amount) || 0), 0)

  return (
    <div className="stack">
      <div className="row-between">
        <p className="muted">
          {staff
            ? 'Write quotes, send them to the client, and mark them paid when the money arrives.'
            : 'Quotes from the team. Accepting one tells us to go ahead.'}
        </p>
        {staff && (
          <button type="button" className="btn btn-primary" onClick={() => open('new')}>
            <Icon name="plus" size={15} />
            New quote
          </button>
        )}
      </div>
      {b.quotes.length ? (
        b.quotes.map((q) => (
          <article key={q.id} className="card quote-card">
            <div className="card-head">
              <div>
                <h2>{q.title}</h2>
                <span className="faint">
                  {dateShort(q.createdAt)}
                  {q.dueDate ? ` · due ${dateShort(`${q.dueDate}T12:00:00`)}` : ''}
                </span>
              </div>
              <Status value={q.status} />
            </div>
            <table className="table quote-table">
              <tbody>
                {q.items.map((i, n) => (
                  <tr key={n}>
                    <td>{i.label}</td>
                    <td className="faint nowrap">
                      {i.qty} × {money(i.amount, q.currency)}
                    </td>
                    <td className="nowrap right-text">{money(i.qty * i.amount, q.currency)}</td>
                  </tr>
                ))}
                <tr className="quote-total">
                  <td colSpan={2}>Total</td>
                  <td className="nowrap right-text">{money(q.total, q.currency)}</td>
                </tr>
              </tbody>
            </table>
            {q.note && <p className="pre muted quote-note">{q.note}</p>}
            <div className="card-foot row">
              {!staff && q.status === 'sent' && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() =>
                    setStatus(
                      q,
                      'accepted',
                      `Accept “${q.title}” for ${money(q.total, q.currency)}?`,
                    )
                  }
                >
                  Accept quote
                </button>
              )}
              {!staff && q.status === 'accepted' && (
                <p className="muted">Accepted. The team will tell you how to pay.</p>
              )}
              {staff && (
                <>
                  {q.status === 'draft' && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setStatus(q, 'sent', 'Send this quote to the client?')}
                    >
                      Send to client
                    </button>
                  )}
                  {(q.status === 'sent' || q.status === 'accepted') && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() =>
                        setStatus(q, 'paid', 'Mark as paid? The client gets a thank-you note.')
                      }
                    >
                      Mark paid
                    </button>
                  )}
                  {q.status !== 'paid' && (
                    <button type="button" className="btn btn-sm btn-ghost" onClick={() => open(q)}>
                      Edit
                    </button>
                  )}
                  {q.status !== 'void' && q.status !== 'draft' && (
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() => setStatus(q, 'void', 'Void this quote?')}
                    >
                      Void
                    </button>
                  )}
                  {(q.status === 'draft' || q.status === 'void') && (
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={async () => {
                        if (
                          !(await confirm({
                            title: 'Delete this quote?',
                            confirm: 'Delete',
                            danger: true,
                          }))
                        )
                          return
                        await del(`${base}/${q.id}`)
                        reload()
                      }}
                    >
                      Delete
                    </button>
                  )}
                </>
              )}
            </div>
          </article>
        ))
      ) : (
        <div className="card">
          <Empty icon="receipt" title="No quotes yet">
            {staff
              ? 'Make one with New quote. Drafts stay hidden until you send them.'
              : 'When the scope is agreed, your quote shows up here.'}
          </Empty>
        </div>
      )}
      <p className="faint">
        Sura keeps records of quotes and payments. Payments themselves happen outside the website
        for now (bank transfer, GCash and so on).
      </p>
      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'New quote' : 'Edit quote'}
        wide
        footer={
          <>
            <span className="grow quote-total-live">
              Total <strong>{money(total, currency)}</strong>
            </span>
            <button type="button" className="btn" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={save}>
              Save
            </button>
          </>
        }
      >
        <div className="stack">
          <div className="form-grid">
            <Input
              label="Title"
              value={f.title}
              onChange={(e) => setF({ ...f, title: e.target.value })}
            />
            <Input
              label="Pay by"
              optional
              type="date"
              value={f.dueDate}
              onChange={(e) => setF({ ...f, dueDate: e.target.value })}
            />
          </div>
          <div className="stack-sm">
            <span className="label">Lines ({currency})</span>
            {f.items.map((it, i) => (
              <div key={i} className="quote-line">
                <input
                  value={it.label}
                  onChange={(e) =>
                    setF({
                      ...f,
                      items: f.items.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)),
                    })
                  }
                  placeholder="What it’s for"
                  aria-label={`Line ${i + 1} description`}
                />
                <input
                  type="number"
                  min={1}
                  value={it.qty}
                  onChange={(e) =>
                    setF({
                      ...f,
                      items: f.items.map((x, j) =>
                        j === i ? { ...x, qty: Number(e.target.value) } : x,
                      ),
                    })
                  }
                  aria-label={`Line ${i + 1} quantity`}
                />
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={it.amount}
                  onChange={(e) =>
                    setF({
                      ...f,
                      items: f.items.map((x, j) =>
                        j === i ? { ...x, amount: Number(e.target.value) } : x,
                      ),
                    })
                  }
                  aria-label={`Line ${i + 1} amount`}
                />
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Remove line ${i + 1}`}
                  onClick={() => setF({ ...f, items: f.items.filter((_, j) => j !== i) })}
                >
                  <Icon name="x" size={15} />
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setF({ ...f, items: [...f.items, { label: '', qty: 1, amount: 0 }] })}
            >
              <Icon name="plus" size={14} />
              Add line
            </button>
          </div>
          <TextArea
            label="Note to the client"
            optional
            rows={3}
            value={f.note}
            onChange={(e) => setF({ ...f, note: e.target.value })}
            placeholder="Payment details, what’s included, how long the price is good for…"
          />
        </div>
      </Dialog>
    </div>
  )
}

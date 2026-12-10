import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { atLeast, isStaff, useAuth } from '../lib/auth'
import { del, patch, post, errorText } from '../lib/api'
import { useLoad, useMedia, useTitle } from '../lib/hooks'
import { ago, dateLong, dateShort } from '../lib/format'
import type { Inquiry, InquiryStatus, Person, Template } from '../lib/types'
import {
  Avatar,
  Back,
  Empty,
  Input,
  Loaded,
  PageHead,
  Segmented,
  Select,
  Status,
  STATUS_LABEL,
  TextArea,
} from '../ui/bits'
import { Dialog } from '../ui/Dialog'
import { Icon } from '../ui/Icon'
import { useFeedback } from '../ui/feedback'
import { TemplatePreview } from '../ui/TemplatePreview'
import { InquiryWizard } from '../site/InquiryWizard'
import { useSite } from '../site/Layout'
import { ChatThread } from './Chat'
import { Notes } from './Notes'
import { usePulse } from './Portal'

const PIPELINE: InquiryStatus[] = ['new', 'talking', 'proposal', 'won', 'lost', 'archived']

export function InquiryList() {
  useTitle('Inquiries')
  const { user } = useAuth()
  const staff = isStaff(user)
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''
  const mine = params.get('mine') === '1'
  const [q, setQ] = useState('')
  const qs = new URLSearchParams()
  if (status) qs.set('status', status)
  if (mine) qs.set('mine', '1')
  if (q.trim()) qs.set('q', q.trim())
  const state = useLoad<{ inquiries: Inquiry[]; counts?: Record<string, number> }>(
    `/inquiries${qs.toString() ? `?${qs}` : ''}`,
  )
  const navigate = useNavigate()
  const set = (k: string, v: string | null) => {
    const next = new URLSearchParams(params)
    if (v) next.set(k, v)
    else next.delete(k)
    setParams(next, { replace: true })
  }

  if (!staff)
    return (
      <div className="app-page">
        <PageHead
          title="Your inquiries"
          actions={
            <Link to="/app/inquiries/new" className="btn btn-primary">
              <Icon name="plus" size={16} />
              New inquiry
            </Link>
          }
        >
          Each inquiry has its own chat with the team.
        </PageHead>
        <Loaded state={state}>
          {({ inquiries }) =>
            inquiries.length ? (
              <div className="card list">
                {inquiries.map((i) => (
                  <Link key={i.id} to={`/app/inquiries/${i.id}`} className="list-item">
                    <span className="chat-icon">
                      <Icon name="inbox" size={18} />
                    </span>
                    <div className="grow">
                      <div className="list-title">{i.businessName}</div>
                      <div className="list-sub">
                        <span className="mono">{i.ref}</span> · {i.websiteKind ?? 'Website'} · sent{' '}
                        {dateShort(i.createdAt)}
                      </div>
                    </div>
                    {i.projectId ? (
                      <span className="pill pill-ok">Project started</span>
                    ) : (
                      <Status value={i.status} />
                    )}
                  </Link>
                ))}
              </div>
            ) : (
              <div className="card">
                <Empty
                  icon="inbox"
                  title="No inquiries yet"
                  action={
                    <Link to="/app/inquiries/new" className="btn btn-primary">
                      Start a project
                    </Link>
                  }
                >
                  Tell us about your business and what you’d like your website to do.
                </Empty>
              </div>
            )
          }
        </Loaded>
      </div>
    )

  const counts = state.data?.counts ?? {}
  return (
    <div className="app-page">
      <PageHead title="Inquiries">
        Everyone who asked about a website. Move them along as you talk.
      </PageHead>
      <div className="pipeline" role="group" aria-label="Filter by stage">
        <button
          type="button"
          className={`pipe ${!status ? 'on' : ''}`}
          onClick={() => set('status', null)}
        >
          <span>All open</span>
          <strong>{(counts.new ?? 0) + (counts.talking ?? 0) + (counts.proposal ?? 0)}</strong>
        </button>
        {PIPELINE.map((s) => (
          <button
            key={s}
            type="button"
            className={`pipe pipe-${s} ${status === s ? 'on' : ''}`}
            onClick={() => set('status', s)}
          >
            <span>{STATUS_LABEL[s]}</span>
            <strong>{counts[s] ?? 0}</strong>
          </button>
        ))}
      </div>
      <div className="toolbar">
        <div className="search grow">
          <Icon name="search" size={16} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, email, business or SR- code"
            aria-label="Search inquiries"
          />
        </div>
        <Segmented
          label="Whose"
          value={mine ? 'mine' : 'all'}
          onChange={(v) => set('mine', v === 'mine' ? '1' : null)}
          options={[
            { value: 'all', label: 'Everyone’s' },
            { value: 'mine', label: 'Assigned to me' },
          ]}
        />
      </div>
      <Loaded state={state}>
        {({ inquiries }) => {
          const shown = status
            ? inquiries
            : inquiries.filter((i) => ['new', 'talking', 'proposal'].includes(i.status))
          return shown.length ? (
            <div className="card table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Who</th>
                    <th>Wants</th>
                    <th>Budget</th>
                    <th>Stage</th>
                    <th>Owner</th>
                    <th>Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((i) => (
                    <tr
                      key={i.id}
                      className="clickable"
                      onClick={() => navigate(`/app/inquiries/${i.id}`)}
                    >
                      <td>
                        <Link
                          to={`/app/inquiries/${i.id}`}
                          className="list-title"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {i.businessName ?? i.name}
                        </Link>
                        <div className="list-sub">
                          {i.name} · <span className="mono">{i.ref}</span>
                        </div>
                      </td>
                      <td>
                        {i.source === 'question' ? (
                          <span className="tag">Question</span>
                        ) : (
                          (i.websiteKind ?? i.templateName ?? 'Website')
                        )}
                      </td>
                      <td className="nowrap">{i.budget ?? <span className="faint">—</span>}</td>
                      <td>
                        <Status value={i.status} />
                      </td>
                      <td className="nowrap">
                        {i.assigneeName ?? <span className="faint">Nobody</span>}
                      </td>
                      <td className="nowrap faint">{ago(i.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="card">
              <Empty icon="inbox" title="Nothing here">
                New inquiries from the website land in this inbox.
              </Empty>
            </div>
          )
        }}
      </Loaded>
    </div>
  )
}

export function InquiryNew() {
  useTitle('New inquiry')
  const navigate = useNavigate()
  const [params] = useSearchParams()
  return (
    <div className="app-page narrow-page">
      <Back to="/app/inquiries" label="Inquiries" />
      <PageHead title="Start a project">
        Five short steps. Your answers are kept if you leave halfway.
      </PageHead>
      <InquiryWizard
        templateSlug={params.get('template')}
        onSent={(inq) => navigate(`/app/inquiries/${inq.id}?sent=1`, { replace: true })}
      />
    </div>
  )
}

interface InquiryBundle {
  inquiry: Inquiry
  template: Template | null
  client: {
    id: string
    name: string
    email: string
    phone: string | null
    company: string | null
    created_at: number
    last_seen_at: number | null
  } | null
}

export function InquiryDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const staff = isStaff(user)
  const [params, setParams] = useSearchParams()
  const state = useLoad<InquiryBundle>(`/inquiries/${id}`)
  const narrow = useMedia('(max-width: 1100px)')
  const [tab, setTab] = useState<'chat' | 'details'>('chat')
  useTitle(state.data?.inquiry.businessName ?? 'Inquiry')
  const sent = params.get('sent') === '1'
  // Opening an inquiry marks it read for you, so your +N on the Inquiries tab goes down now.
  const { refresh: refreshPulse } = usePulse()
  const loadedId = state.data?.inquiry.id
  useEffect(() => {
    if (staff && loadedId) refreshPulse()
  }, [staff, loadedId, refreshPulse])

  return (
    <div className="app-page">
      <Back to="/app/inquiries" label="Inquiries" />
      <Loaded state={state}>
        {(d) => {
          const i = d.inquiry
          const details = <InquiryDetails d={d} reload={state.reload} />
          const chat = i.conversationId ? (
            <div className="card inquiry-chat">
              <ChatThread chatId={i.conversationId} embedded />
            </div>
          ) : (
            <div className="card card-pad stack-sm">
              <h3>No chat for this one</h3>
              <p className="muted">
                This came from the website’s quick question form. Reply to{' '}
                <a className="text-link" href={`mailto:${i.email}`}>
                  {i.email}
                </a>
                .
              </p>
            </div>
          )
          return (
            <>
              <header className="page-head">
                <div>
                  <p className="kicker">
                    <span className="mono">{i.ref}</span> ·{' '}
                    {i.source === 'question' ? 'Quick question' : 'Project inquiry'} ·{' '}
                    {dateLong(i.createdAt)}
                  </p>
                  <h1>{i.businessName ?? i.name}</h1>
                  <div className="row page-sub">
                    <Status value={i.status} />
                    {i.assigneeName && <span className="faint">Handled by {i.assigneeName}</span>}
                  </div>
                </div>
                {i.projectId && (
                  <Link to={`/app/projects/${i.projectId}`} className="btn btn-primary">
                    <Icon name="folder" size={16} />
                    Open project
                  </Link>
                )}
              </header>
              {sent && (
                <div className="callout callout-ok">
                  <Icon name="check" size={18} />
                  <span className="grow">
                    <strong>Inquiry sent.</strong> We’ll reply in the chat below. You’ll also see a
                    number on the bell when we do.
                  </span>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Hide"
                    onClick={() => setParams({}, { replace: true })}
                  >
                    <Icon name="x" size={16} />
                  </button>
                </div>
              )}
              {narrow && (
                <Segmented
                  label="Show"
                  value={tab}
                  onChange={setTab}
                  options={[
                    { value: 'chat', label: 'Chat', icon: 'chat' },
                    { value: 'details', label: 'Details', icon: 'file' },
                  ]}
                />
              )}
              <div className="inquiry-grid">
                {(!narrow || tab === 'details') && (
                  <div className="stack">
                    {staff && <TeamControls d={d} reload={state.reload} />}
                    {details}
                    {staff && <Notes type="inquiry" id={i.id} />}
                  </div>
                )}
                {(!narrow || tab === 'chat') && chat}
              </div>
            </>
          )
        }}
      </Loaded>
    </div>
  )
}

function InquiryDetails({ d, reload }: { d: InquiryBundle; reload: () => void }) {
  const { user } = useAuth()
  const i = d.inquiry
  const [editing, setEditing] = useState(false)
  const canEdit = !isStaff(user) && !['won', 'lost', 'archived'].includes(i.status)
  const row = (label: string, value: React.ReactNode) =>
    value ? (
      <div>
        <dt>{label}</dt>
        <dd>{value}</dd>
      </div>
    ) : null
  return (
    <section className="card">
      <div className="card-head">
        <h2>What they asked for</h2>
        {canEdit && (
          <button type="button" className="btn btn-sm" onClick={() => setEditing(true)}>
            <Icon name="edit" size={14} />
            Edit
          </button>
        )}
      </div>
      <div className="card-body stack">
        {d.template && (
          <Link to={`/templates/${d.template.slug}`} className="mini-template">
            <span className="mini-template-frame">
              <TemplatePreview template={d.template} />
            </span>
            <span>
              <span className="faint">Template</span>
              <br />
              <strong>{d.template.name}</strong>
            </span>
          </Link>
        )}
        <dl className="facts">
          {row('Business type', i.businessType)}
          {row('Kind of site', i.websiteKind)}
          {row('Pages', i.pages.length ? i.pages.join(', ') : null)}
          {row('Features', i.features.length ? i.features.join(', ') : null)}
          {row('Style', i.design.style)}
          {row(
            'Colors',
            i.design.colors?.length ? (
              <span className="row">
                {i.design.colors.map((c) => (
                  <span key={c} className="swatch" style={{ background: c }} title={c} />
                ))}
              </span>
            ) : null,
          )}
          {row(
            'Examples',
            i.design.references?.length ? (
              <span className="stack-sm">
                {i.design.references.map((r) => (
                  <a
                    key={r}
                    href={r.startsWith('http') ? r : `https://${r}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-link break"
                  >
                    {r}
                  </a>
                ))}
              </span>
            ) : null,
          )}
          {row('Budget', i.budget)}
          {row('Timeline', i.timeline)}
          {row('Phone', i.phone)}
        </dl>
        <div>
          <p className="label">In their words</p>
          <p className="pre muted">{i.details}</p>
        </div>
        {i.design.notes && (
          <div>
            <p className="label">About the look</p>
            <p className="pre muted">{i.design.notes}</p>
          </div>
        )}
      </div>
      {canEdit && (
        <EditInquiry open={editing} onClose={() => setEditing(false)} i={i} reload={reload} />
      )}
    </section>
  )
}

function EditInquiry({
  open,
  onClose,
  i,
  reload,
}: {
  open: boolean
  onClose: () => void
  i: Inquiry
  reload: () => void
}) {
  const { settings } = useSite()
  const { toast } = useFeedback()
  const [f, setF] = useState({
    businessName: i.businessName ?? '',
    budget: i.budget ?? '',
    timeline: i.timeline ?? '',
    details: i.details,
  })
  const [error, setError] = useState<string | null>(null)
  const save = async () => {
    try {
      await patch(`/inquiries/${i.id}`, f)
      onClose()
      reload()
      toast('Saved. The team will see your changes.')
    } catch (err) {
      setError(errorText(err))
    }
  }
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Edit your inquiry"
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={save}>
            Save
          </button>
        </>
      }
    >
      <div className="stack">
        {error && <p className="form-error">{error}</p>}
        <Input
          label="Business name"
          value={f.businessName}
          onChange={(e) => setF({ ...f, businessName: e.target.value })}
        />
        <div className="form-grid">
          <Select
            label="Budget"
            value={f.budget}
            onChange={(e) => setF({ ...f, budget: e.target.value })}
            options={[
              { value: '', label: 'Prefer not to say' },
              ...(settings?.inquiry.budgets ?? []),
            ]}
          />
          <Select
            label="Timeline"
            value={f.timeline}
            onChange={(e) => setF({ ...f, timeline: e.target.value })}
            options={[{ value: '', label: 'Not sure' }, ...(settings?.inquiry.timelines ?? [])]}
          />
        </div>
        <TextArea
          label="About your project"
          rows={6}
          value={f.details}
          onChange={(e) => setF({ ...f, details: e.target.value })}
        />
      </div>
    </Dialog>
  )
}

function TeamControls({ d, reload }: { d: InquiryBundle; reload: () => void }) {
  const { user } = useAuth()
  const { toast, confirm } = useFeedback()
  const navigate = useNavigate()
  const i = d.inquiry
  const team = useLoad<{ people: Person[] }>('/people?role=staff')
  const pulse = usePulse()
  const [convertOpen, setConvertOpen] = useState(false)
  const [name, setName] = useState(i.businessName ?? i.name)

  const update = async (body: Record<string, unknown>, msg: string) => {
    try {
      await patch(`/inquiries/${i.id}`, body)
      reload()
      pulse.refresh() // the Inquiries badge counts new ones

      toast(msg)
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }
  const followDate = i.followUpAt ? new Date(i.followUpAt).toISOString().slice(0, 10) : ''

  return (
    <section className="card">
      <div className="card-head">
        <h2>Manage</h2>
      </div>
      <div className="card-body stack">
        <div className="form-grid">
          <Select
            label="Stage"
            value={i.status}
            onChange={(e) =>
              update({ status: e.target.value }, `Moved to ${STATUS_LABEL[e.target.value]}`)
            }
            options={PIPELINE.map((s) => ({ value: s, label: STATUS_LABEL[s]! }))}
          />
          <Select
            label="Handled by"
            value={i.assigneeId ?? ''}
            onChange={(e) => update({ assigneeId: e.target.value || null }, 'Owner updated')}
            options={[
              { value: '', label: 'Nobody yet' },
              ...(team.data?.people ?? []).map((p) => ({ value: p.id, label: p.name })),
            ]}
          />
          <Input
            label="Follow up on"
            type="date"
            value={followDate}
            onChange={(e) =>
              update(
                {
                  followUpAt: e.target.value
                    ? new Date(`${e.target.value}T09:00:00`).getTime()
                    : null,
                },
                e.target.value ? 'Follow-up set' : 'Follow-up cleared',
              )
            }
            className="span-2"
          />
        </div>
        {d.client ? (
          <Link to={`/app/clients/${d.client.id}`} className="person-card">
            <Avatar name={d.client.name} tone={0} size={36} />
            <span className="grow">
              <strong>{d.client.name}</strong>
              <br />
              <span className="faint break">{d.client.email}</span>
            </span>
            <Icon name="arrow-right" size={16} />
          </Link>
        ) : (
          <p className="faint">
            No account. Email:{' '}
            <a className="text-link" href={`mailto:${i.email}`}>
              {i.email}
            </a>
            {i.phone && ` · ${i.phone}`}
          </p>
        )}
        <div className="row">
          {!i.projectId && i.userId && (
            <button type="button" className="btn btn-primary" onClick={() => setConvertOpen(true)}>
              <Icon name="folder" size={16} />
              Make it a project
            </button>
          )}
          {atLeast(user, 'admin') && (
            <button
              type="button"
              className="btn btn-danger"
              onClick={async () => {
                if (
                  !(await confirm({
                    title: `Delete ${i.ref}?`,
                    body: 'The inquiry, its chat and team notes will be removed for good.',
                    confirm: 'Delete',
                    danger: true,
                  }))
                )
                  return
                await del(`/inquiries/${i.id}`)
                toast('Inquiry deleted')
                navigate('/app/inquiries')
              }}
            >
              <Icon name="trash" size={15} />
              Delete
            </button>
          )}
        </div>
      </div>
      <Dialog
        open={convertOpen}
        onClose={() => setConvertOpen(false)}
        title="Start a project"
        kicker={i.ref}
        footer={
          <>
            <button type="button" className="btn" onClick={() => setConvertOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={async () => {
                try {
                  const { projectId } = await post<{ projectId: string }>(
                    `/inquiries/${i.id}/convert`,
                    { name },
                  )
                  toast('Project created. The client can see it now.')
                  navigate(`/app/projects/${projectId}`)
                } catch (err) {
                  toast(errorText(err), 'bad')
                }
              }}
            >
              Create project
            </button>
          </>
        }
      >
        <div className="stack">
          <Input label="Project name" value={name} onChange={(e) => setName(e.target.value)} />
          <p className="muted">
            This marks the inquiry as Won, opens a project page the client can see, and sets up a
            client chat and a team-only chat. Their pages and features become the starting scope.
          </p>
        </div>
      </Dialog>
    </section>
  )
}

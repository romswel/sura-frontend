import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { atLeast, useAuth } from '../lib/auth'
import { del, patch, post, errorText } from '../lib/api'
import { useDraft, useLoad, useTitle } from '../lib/hooks'
import { ago, dateShort, due } from '../lib/format'
import type { Person, ProjectBundle, ProjectStatus } from '../lib/types'
import {
  Avatar,
  Back,
  CopyButton,
  Empty,
  Input,
  Loaded,
  Progress,
  Select,
  Stars,
  Status,
  STATUS_LABEL,
  Tabs,
  TextArea,
} from '../ui/bits'
import { Dialog } from '../ui/Dialog'
import { Icon, type IconName } from '../ui/Icon'
import { useFeedback } from '../ui/feedback'
import { ChatThread } from './Chat'
import { Notes } from './Notes'
import { TaskBoard } from './Tasks'
import { Approvals, Billing, DesignTab, Files, PreviewTab, Scope, Vault } from './ProjectTabs'

type Tab =
  | 'overview'
  | 'tasks'
  | 'scope'
  | 'design'
  | 'preview'
  | 'chat'
  | 'team'
  | 'approvals'
  | 'files'
  | 'vault'
  | 'billing'
  | 'people'
  | 'notes'

const STAGES: ProjectStatus[] = ['planning', 'design', 'building', 'review', 'launched']

export interface TabProps {
  b: ProjectBundle
  reload: () => void
}

export function ProjectPage() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const state = useLoad<ProjectBundle>(`/projects/${id}`)
  useTitle(state.data?.project.name ?? 'Project')
  const tab = (params.get('tab') as Tab) ?? 'overview'
  const setTab = (t: Tab) => setParams(t === 'overview' ? {} : { tab: t }, { replace: true })

  return (
    <div className="app-page">
      <Back to="/app/projects" label="Projects" />
      <Loaded state={state}>
        {(b) => {
          const staff = b.viewer.staff
          const p = b.project
          const pending = b.approvals.filter((a) => a.status === 'pending').length
          const tabs: {
            id: Tab
            label: string
            icon: IconName
            count?: number
            staffOnly?: boolean
          }[] = [
            { id: 'overview', label: 'Overview', icon: 'home' },
            {
              id: 'tasks',
              label: 'Tasks',
              icon: 'board',
              count: b.tasks.filter((t) => t.status !== 'done').length,
              staffOnly: true,
            },
            { id: 'chat', label: staff ? 'Client chat' : 'Chat', icon: 'chat' },
            { id: 'team', label: 'Team chat', icon: 'lock', staffOnly: true },
            {
              id: 'scope',
              label: 'Scope',
              icon: 'list',
              count: b.scope.filter((s) => s.status === 'requested').length,
            },
            { id: 'design', label: 'Design', icon: 'palette' },
            { id: 'preview', label: 'Preview', icon: 'monitor' },
            { id: 'approvals', label: 'Approvals', icon: 'check', count: pending },
            { id: 'files', label: 'Files & links', icon: 'link' },
            { id: 'vault', label: 'Logins', icon: 'key' },
            { id: 'billing', label: 'Quotes', icon: 'receipt' },
            { id: 'people', label: 'People', icon: 'users', staffOnly: true },
            { id: 'notes', label: 'Notes', icon: 'edit', staffOnly: true },
          ]
          const visible = tabs.filter((t) => staff || !t.staffOnly)
          const current = visible.some((t) => t.id === tab) ? tab : 'overview'
          const d = due(p.dueDate)
          return (
            <>
              <header className="project-head">
                <div className="grow">
                  <p className="kicker">{p.clientCompany || p.clientName || 'Internal project'}</p>
                  <h1>{p.name}</h1>
                  <div className="row page-sub">
                    <Status value={p.status} />
                    <span className="faint">{p.progress}% done</span>
                    {d && (
                      <span
                        className={`faint ${d.overdue && p.status !== 'launched' ? 'text-bad' : ''}`}
                      >
                        Due {d.label}
                      </span>
                    )}
                    {p.liveUrl && (
                      <a
                        href={p.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="faint row"
                        style={{ gap: 4 }}
                      >
                        <Icon name="globe" size={14} />
                        {p.liveUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                      </a>
                    )}
                  </div>
                </div>
                <div className="avatars" aria-label="People on this project">
                  {b.members.slice(0, 5).map((m) => (
                    <Avatar
                      key={m.id}
                      name={m.name}
                      tone={m.tone}
                      id={m.id}
                      photo={m.avatarAt}
                      size={34}
                    />
                  ))}
                </div>
              </header>
              <Tabs label="Project sections" tabs={visible} value={current} onChange={setTab} />
              {current === 'overview' && <Overview b={b} reload={state.reload} goto={setTab} />}
              {current === 'tasks' && <TaskBoard b={b} reload={state.reload} />}
              {current === 'chat' && p.clientChannelId && (
                <div className="card project-chat">
                  <ChatThread chatId={p.clientChannelId} embedded />
                </div>
              )}
              {current === 'team' && p.teamChannelId && (
                <div className="card project-chat">
                  <p className="chat-banner">
                    <Icon name="lock" size={14} /> Team only. The client can’t see this chat.
                  </p>
                  <ChatThread chatId={p.teamChannelId} embedded />
                </div>
              )}
              {current === 'scope' && <Scope b={b} reload={state.reload} />}
              {current === 'design' && <DesignTab b={b} reload={state.reload} />}
              {current === 'preview' && <PreviewTab b={b} reload={state.reload} />}
              {current === 'approvals' && <Approvals b={b} reload={state.reload} />}
              {current === 'files' && <Files b={b} reload={state.reload} />}
              {current === 'vault' && <Vault b={b} reload={state.reload} />}
              {current === 'billing' && <Billing b={b} reload={state.reload} />}
              {current === 'people' && <People b={b} reload={state.reload} />}
              {current === 'notes' && <Notes type="project" id={p.id} />}
            </>
          )
        }}
      </Loaded>
    </div>
  )
}

function Overview({ b, reload, goto }: TabProps & { goto: (t: Tab) => void }) {
  const { toast } = useFeedback()
  const p = b.project
  const staff = b.viewer.staff
  const [edit, setEdit] = useState(false)
  const [update, setUpdate, draft] = useDraft(`update.${p.id}`, '')
  const stageIndex = STAGES.indexOf(p.status)
  const pending = b.approvals.filter((a) => a.status === 'pending')

  const toggleMilestone = async (id: string, status: string) => {
    await patch(`/projects/${p.id}/milestones/${id}`, {
      status: status === 'done' ? 'upcoming' : 'done',
    })
    reload()
  }
  const postUpdate = async () => {
    try {
      await post(`/projects/${p.id}/updates`, { text: update })
      setUpdate('')
      draft.clear()
      reload()
      toast('Update posted. The client got a notification.')
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }

  return (
    <div className="overview">
      <div className="stack">
        <section className="card card-pad stack">
          <div className="row-between">
            <h2 className="card-title">Where things are</h2>
            {staff && (
              <button type="button" className="btn btn-sm" onClick={() => setEdit(true)}>
                <Icon name="edit" size={14} />
                Edit project
              </button>
            )}
          </div>
          <ol className="stages">
            {STAGES.map((s, i) => (
              <li
                key={s}
                className={
                  i < stageIndex || p.status === 'launched' ? 'done' : i === stageIndex ? 'on' : ''
                }
              >
                <span className="stage-dot">
                  {i < stageIndex || p.status === 'launched' ? (
                    <Icon name="check" size={12} />
                  ) : (
                    i + 1
                  )}
                </span>
                <span>{STATUS_LABEL[s]}</span>
              </li>
            ))}
          </ol>
          {['on_hold', 'cancelled'].includes(p.status) && (
            <p className="form-note">This project is {STATUS_LABEL[p.status]?.toLowerCase()}.</p>
          )}
          <div className="project-progress big">
            <Progress value={p.progress} />
            <span className="mono">{p.progress}%</span>
          </div>
          {p.summary && <p className="muted pre">{p.summary}</p>}
          <div className="row">
            {p.previewUrl && (
              <button type="button" className="btn btn-sm" onClick={() => goto('preview')}>
                <Icon name="monitor" size={15} />
                See the preview
              </button>
            )}
            {p.liveUrl && (
              <a className="btn btn-sm" href={p.liveUrl} target="_blank" rel="noreferrer">
                <Icon name="globe" size={15} />
                Open live site
              </a>
            )}
            <button type="button" className="btn btn-sm" onClick={() => goto('chat')}>
              <Icon name="chat" size={15} />
              {staff ? 'Client chat' : 'Message the team'}
            </button>
          </div>
        </section>

        {pending.length > 0 && (
          <button type="button" className="callout" onClick={() => goto('approvals')}>
            <Icon name="check" size={18} />
            <span className="grow">
              <strong>{staff ? 'Waiting on the client:' : 'Waiting for your OK:'}</strong>{' '}
              {pending.map((a) => a.title).join(', ')}
            </span>
            <Icon name="arrow-right" size={16} />
          </button>
        )}

        {staff && (
          <section className="card card-pad stack-sm">
            <h2 className="card-title">Post an update for the client</h2>
            <TextArea
              label="Update"
              className="sr-label"
              rows={2}
              value={update}
              onChange={(e) => setUpdate(e.target.value)}
              placeholder="e.g. Homepage design is ready. Have a look in Preview."
              maxLength={300}
            />
            <div className="row-between">
              <span className="faint">They’ll get a notification and see it in the timeline.</span>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                disabled={!update.trim()}
                onClick={postUpdate}
              >
                Post update
              </button>
            </div>
          </section>
        )}

        <section className="card">
          <div className="card-head">
            <h2>Timeline</h2>
          </div>
          {b.activity.length ? (
            <ul className="feed">
              {b.activity.map((a) => (
                <li key={a.id} className={a.kind === 'post' ? 'feed-post' : ''}>
                  <span className="feed-dot" />
                  <div>
                    <p className={a.kind === 'post' ? 'pre' : ''}>{a.text}</p>
                    <span className="faint">
                      {a.kind === 'post' && a.actorName ? `${a.actorName} · ` : ''}
                      {ago(a.createdAt)}
                      {a.visibility === 'team' && staff ? ' · team only' : ''}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty icon="list" title="Nothing yet" />
          )}
        </section>
      </div>

      <div className="stack">
        <Milestones b={b} reload={reload} toggle={toggleMilestone} />
        <section className="card">
          <div className="card-head">
            <h2>People</h2>
          </div>
          <div className="list">
            {b.members.map((m) => (
              <div key={m.id} className="list-item">
                <Avatar name={m.name} tone={m.tone} id={m.id} photo={m.avatarAt} size={32} />
                <div className="grow">
                  <div className="list-title">{m.name}</div>
                  <div className="list-sub">
                    {m.projectRole === 'client'
                      ? (m.company ?? 'Client')
                      : m.projectRole === 'lead'
                        ? `Lead · ${m.title ?? 'Sura'}`
                        : (m.title ?? 'Sura team')}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
        {!staff && p.status === 'launched' && <ReviewCard b={b} reload={reload} />}
      </div>

      {staff && <EditProject open={edit} onClose={() => setEdit(false)} b={b} reload={reload} />}
    </div>
  )
}

function Milestones({
  b,
  reload,
  toggle,
}: TabProps & { toggle: (id: string, status: string) => void }) {
  const staff = b.viewer.staff
  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const { confirm } = useFeedback()
  return (
    <section className="card">
      <div className="card-head">
        <h2>Milestones</h2>
        <span className="faint">
          {b.milestones.filter((m) => m.status === 'done').length}/{b.milestones.length}
        </span>
      </div>
      <ul className="milestones">
        {b.milestones.map((m) => {
          const d = due(m.dueDate)
          return (
            <li key={m.id} className={`ms-${m.status}`}>
              {staff ? (
                <button
                  type="button"
                  className="ms-check"
                  onClick={() => toggle(m.id, m.status)}
                  aria-label={
                    m.status === 'done' ? `Mark ${m.title} not done` : `Mark ${m.title} done`
                  }
                >
                  {m.status === 'done' && <Icon name="check" size={13} />}
                </button>
              ) : (
                <span className="ms-check">
                  {m.status === 'done' && <Icon name="check" size={13} />}
                </span>
              )}
              <span className="grow">
                {m.title}
                {m.status === 'current' && <span className="pill pill-warn ms-now">Now</span>}
              </span>
              {d && <span className="faint nowrap">{d.label}</span>}
              {staff && (
                <span className="ms-tools">
                  {m.status !== 'current' && m.status !== 'done' && (
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Set ${m.title} as current`}
                      title="Set as current"
                      onClick={async () => {
                        await patch(`/projects/${b.project.id}/milestones/${m.id}`, {
                          status: 'current',
                        })
                        reload()
                      }}
                    >
                      <Icon name="flag" size={14} />
                    </button>
                  )}
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Remove ${m.title}`}
                    onClick={async () => {
                      if (
                        await confirm({
                          title: `Remove “${m.title}”?`,
                          confirm: 'Remove',
                          danger: true,
                        })
                      ) {
                        await del(`/projects/${b.project.id}/milestones/${m.id}`)
                        reload()
                      }
                    }}
                  >
                    <Icon name="x" size={14} />
                  </button>
                </span>
              )}
            </li>
          )
        })}
      </ul>
      {staff && (
        <form
          className="ms-add"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!title.trim()) return
            await post(`/projects/${b.project.id}/milestones`, { title, dueDate: date || null })
            setTitle('')
            setDate('')
            reload()
          }}
        >
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add a milestone"
            aria-label="New milestone"
          />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-label="Due date"
          />
          <button className="btn btn-sm" disabled={!title.trim()}>
            Add
          </button>
        </form>
      )}
    </section>
  )
}

function ReviewCard({ b, reload }: TabProps) {
  const { toast } = useFeedback()
  const [rating, setRating] = useState(b.review?.rating ?? 5)
  const [body, setBody] = useState(b.review?.body ?? '')
  const [open, setOpen] = useState(!b.review)
  const save = async () => {
    try {
      await post('/me/reviews', { projectId: b.project.id, rating, body })
      toast('Thank you! The team will check it before it goes on the website.')
      setOpen(false)
      reload()
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }
  return (
    <section className="card card-pad stack-sm">
      <h2 className="card-title">{b.review ? 'Your review' : 'How did we do?'}</h2>
      {b.review && !open ? (
        <>
          <Stars value={b.review.rating} />
          <p className="muted pre">{b.review.body}</p>
          <p className="faint">
            {b.review.status === 'approved'
              ? 'Shown on our Reviews page.'
              : b.review.status === 'pending'
                ? 'Waiting for the team to approve it.'
                : 'Not shown publicly.'}
          </p>
          <button type="button" className="btn btn-sm" onClick={() => setOpen(true)}>
            Edit review
          </button>
        </>
      ) : (
        <>
          <p className="muted">
            Your site is live. A short review helps other business owners decide.
          </p>
          <Stars value={rating} onChange={setRating} size={22} />
          <TextArea
            label="Your review"
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="What was it like working with us?"
          />
          <button
            type="button"
            className="btn btn-primary"
            disabled={body.trim().length < 10}
            onClick={save}
          >
            Send review
          </button>
        </>
      )}
    </section>
  )
}

function EditProject({
  open,
  onClose,
  b,
  reload,
}: TabProps & { open: boolean; onClose: () => void }) {
  const p = b.project
  const { user } = useAuth()
  const { toast, confirm } = useFeedback()
  const navigate = useNavigate()
  const [f, setF] = useState({
    name: p.name,
    status: p.status,
    progress: p.progress,
    summary: p.summary,
    previewUrl: p.previewUrl ?? '',
    liveUrl: p.liveUrl ?? '',
    startDate: p.startDate ?? '',
    dueDate: p.dueDate ?? '',
  })
  const [error, setError] = useState<string | null>(null)
  const save = async () => {
    setError(null)
    try {
      await patch(`/projects/${p.id}`, {
        ...f,
        previewUrl: f.previewUrl || null,
        liveUrl: f.liveUrl || null,
        startDate: f.startDate || null,
        dueDate: f.dueDate || null,
      })
      onClose()
      reload()
      toast('Project saved')
    } catch (err) {
      setError(errorText(err))
    }
  }
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Edit project"
      wide
      footer={
        <>
          {atLeast(user, 'admin') && (
            <button
              type="button"
              className="btn btn-danger"
              style={{ marginRight: 'auto' }}
              onClick={async () => {
                if (
                  !(await confirm({
                    title: `Delete ${p.name}?`,
                    body: 'Everything in this project goes: chats, tasks, logins, quotes. This can’t be undone.',
                    confirm: 'Delete project',
                    danger: true,
                  }))
                )
                  return
                await del(`/projects/${p.id}`)
                toast('Project deleted')
                navigate('/app/projects')
              }}
            >
              Delete
            </button>
          )}
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={save}>
            Save
          </button>
        </>
      }
    >
      <div className="form-grid">
        {error && <p className="form-error span-2">{error}</p>}
        <Input
          label="Name"
          value={f.name}
          onChange={(e) => setF({ ...f, name: e.target.value })}
          className="span-2"
        />
        <Select
          label="Stage"
          value={f.status}
          onChange={(e) => setF({ ...f, status: e.target.value as ProjectStatus })}
          options={[...STAGES, 'on_hold', 'cancelled'].map((s) => ({
            value: s,
            label: STATUS_LABEL[s]!,
          }))}
        />
        <div className="field">
          <label htmlFor="progress">Progress: {f.progress}%</label>
          <input
            id="progress"
            type="range"
            min={0}
            max={100}
            step={5}
            value={f.progress}
            onChange={(e) => setF({ ...f, progress: Number(e.target.value) })}
          />
        </div>
        <Input
          label="Preview link"
          optional
          value={f.previewUrl}
          onChange={(e) => setF({ ...f, previewUrl: e.target.value })}
          placeholder="https://preview.example.com"
          hint="The client sees this in the Preview tab."
        />
        <Input
          label="Live site"
          optional
          value={f.liveUrl}
          onChange={(e) => setF({ ...f, liveUrl: e.target.value })}
          placeholder="https://theirbusiness.com"
        />
        <Input
          label="Start date"
          optional
          type="date"
          value={f.startDate}
          onChange={(e) => setF({ ...f, startDate: e.target.value })}
        />
        <Input
          label="Due date"
          optional
          type="date"
          value={f.dueDate}
          onChange={(e) => setF({ ...f, dueDate: e.target.value })}
        />
        <TextArea
          label="Summary"
          optional
          rows={4}
          value={f.summary}
          onChange={(e) => setF({ ...f, summary: e.target.value })}
          className="span-2"
        />
      </div>
    </Dialog>
  )
}

function People({ b, reload }: TabProps) {
  const { user } = useAuth()
  const { toast, confirm } = useFeedback()
  const people = useLoad<{ people: Person[] }>('/people')
  const [pick, setPick] = useState('')
  const [role, setRole] = useState('member')
  const [invite, setInvite] = useState<string | null>(null)
  const me = b.members.find((m) => m.id === user!.id)
  const canManage = atLeast(user, 'admin') || me?.projectRole === 'lead'
  const inProject = new Set(b.members.map((m) => m.id))
  const add = async () => {
    try {
      await post(`/projects/${b.project.id}/members`, { userId: pick, role })
      setPick('')
      reload()
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }
  return (
    <div className="two-col">
      <section className="card">
        <div className="card-head">
          <h2>On this project</h2>
        </div>
        <div className="list">
          {b.members.map((m) => (
            <div key={m.id} className="list-item">
              <Avatar name={m.name} tone={m.tone} id={m.id} photo={m.avatarAt} size={34} />
              <div className="grow">
                <div className="list-title">{m.name}</div>
                <div className="list-sub break">{m.email}</div>
              </div>
              <span className="tag">
                {m.projectRole === 'client'
                  ? 'Client'
                  : m.projectRole === 'lead'
                    ? 'Lead'
                    : 'Member'}
              </span>
              {canManage && m.id !== user!.id && (
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Remove ${m.name}`}
                  onClick={async () => {
                    if (
                      !(await confirm({
                        title: `Remove ${m.name}?`,
                        body: 'They lose access to this project and its chats.',
                        confirm: 'Remove',
                        danger: true,
                      }))
                    )
                      return
                    await del(`/projects/${b.project.id}/members/${m.id}`)
                    reload()
                  }}
                >
                  <Icon name="x" size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
      {canManage && (
        <div className="stack">
          <section className="card card-pad stack-sm">
            <h2 className="card-title">Add someone</h2>
            <Select
              label="Person"
              value={pick}
              onChange={(e) => setPick(e.target.value)}
              options={[
                { value: '', label: 'Choose…' },
                ...(people.data?.people ?? [])
                  .filter((p) => !inProject.has(p.id))
                  .map((p) => ({
                    value: p.id,
                    label: `${p.name} (${p.role === 'client' ? 'client' : (p.title ?? 'team')})`,
                  })),
              ]}
            />
            <Select
              label="Role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              options={[
                { value: 'member', label: 'Member' },
                { value: 'lead', label: 'Lead (can add people)' },
              ]}
              hint="Clients always join as Client."
            />
            <button type="button" className="btn btn-primary" disabled={!pick} onClick={add}>
              Add to project
            </button>
          </section>
          {atLeast(user, 'admin') && (
            <section className="card card-pad stack-sm">
              <h2 className="card-title">Invite someone from the client’s side</h2>
              <p className="muted">
                For a business partner or staff who doesn’t have an account yet. They join this
                project as a client.
              </p>
              {invite ? (
                <div className="stack-sm">
                  <code className="code-box break">{invite}</code>
                  <CopyButton text={invite} label="Copy invite link" />
                  <p className="faint">Works once, for 7 days. Send it to them yourself.</p>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn"
                  onClick={async () => {
                    try {
                      const r = await post<{ path: string }>('/admin/invites', {
                        role: 'client',
                        projectId: b.project.id,
                      })
                      setInvite(`${location.origin}${r.path}`)
                    } catch (err) {
                      toast(errorText(err), 'bad')
                    }
                  }}
                >
                  <Icon name="link" size={15} />
                  Make an invite link
                </button>
              )}
            </section>
          )}
        </div>
      )}
      {!canManage && (
        <p className="faint">Only the project lead or an admin can change who’s on this project.</p>
      )}
      <p className="faint">Started {dateShort(b.project.createdAt)}</p>
    </div>
  )
}

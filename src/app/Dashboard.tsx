import { Link, useNavigate } from 'react-router'
import { isStaff, useAuth } from '../lib/auth'
import { post, errorText } from '../lib/api'
import { useLoad, useTitle } from '../lib/hooks'
import { ago, dateShort, due, shownName } from '../lib/format'
import type { Activity, Inquiry, Project, Task, Template } from '../lib/types'
import { Empty, Loaded, Progress, Status } from '../ui/bits'
import { Icon, type IconName } from '../ui/Icon'
import { useFeedback } from '../ui/feedback'
import { TemplateCard } from '../site/TemplateCard'

interface ClientHome {
  kind: 'client'
  projects: Project[]
  inquiries: Inquiry[]
  saved: Template[]
  approvals: { id: string; title: string; projectId: string; projectName: string }[]
  supportChatId: string | null
}
interface TeamHome {
  kind: 'team'
  counts: Record<string, number>
  myTasks: Task[]
  followUps: Inquiry[]
  newInquiries: Inquiry[]
  projects: Project[]
  activity: Activity[]
}

const hello = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export function useOpenSupport() {
  const navigate = useNavigate()
  const { toast } = useFeedback()
  return async () => {
    try {
      const { id } = await post<{ id: string }>('/chats/support')
      navigate(`/app/messages/${id}`)
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }
}

export function Dashboard() {
  useTitle('Home')
  const { user } = useAuth()
  const state = useLoad<ClientHome | TeamHome>('/me/home')
  return (
    <div className="app-page">
      <header className="page-head dash-head">
        <div>
          <p className="kicker dash-date">
            {new Date().toLocaleDateString(undefined, {
              weekday: 'long',
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </p>
          <h1>Welcome back, {shownName(user!)}</h1>
          <p className="muted dash-lead">{hello()}. Here’s what needs your attention today.</p>
        </div>
        {isStaff(user) ? (
          <div className="page-actions">
            <Link to="/app/projects?new=1" className="btn">
              <Icon name="plus" size={16} />
              New project
            </Link>
            <Link to="/app/inquiries" className="btn btn-accent">
              <Icon name="mail" size={16} />
              Open inbox
            </Link>
          </div>
        ) : (
          <Link to="/app/inquiries/new" className="btn btn-primary">
            <Icon name="plus" size={16} />
            Start a project
          </Link>
        )}
      </header>
      <Loaded state={state}>
        {(d) => (d.kind === 'client' ? <ClientDashboard d={d} /> : <TeamDashboard d={d} />)}
      </Loaded>
    </div>
  )
}

function ClientDashboard({ d }: { d: ClientHome }) {
  const openSupport = useOpenSupport()
  const fresh = !d.projects.length && !d.inquiries.length

  return (
    <div className="dash">
      {d.approvals.length > 0 && (
        <div className="callouts">
          {d.approvals.map((a) => (
            <Link key={a.id} to={`/app/projects/${a.projectId}?tab=approvals`} className="callout">
              <Icon name="check" size={18} />
              <span className="grow">
                <strong>Waiting for your OK:</strong> {a.title}
                <span className="faint"> · {a.projectName}</span>
              </span>
              <Icon name="arrow-right" size={16} />
            </Link>
          ))}
        </div>
      )}

      {fresh && (
        <section className="card card-pad onboarding">
          <div>
            <h2>Here’s how to get started</h2>
            <p className="muted">
              Nothing here yet, and that’s fine. Pick whichever step feels right.
            </p>
          </div>
          <ol className="onboard-steps">
            {(
              [
                [
                  'layout',
                  'Look at templates',
                  'Save the ones you like. They’ll show up below.',
                  '/templates',
                  'Browse templates',
                ],
                [
                  'inbox',
                  'Send an inquiry',
                  'Tell us about your business. Takes about five minutes.',
                  '/app/inquiries/new',
                  'Start a project',
                ],
                [
                  'chat',
                  'Just ask us something',
                  'Not ready yet? Message the team. No commitment.',
                  null,
                  'Message the team',
                ],
              ] as [IconName, string, string, string | null, string][]
            ).map(([icon, title, text, to, cta], i) => (
              <li key={title}>
                <span className="onboard-num">{i + 1}</span>
                <Icon name={icon} size={20} />
                <h3>{title}</h3>
                <p className="muted">{text}</p>
                {to ? (
                  <Link to={to} className={`btn btn-sm ${i === 1 ? 'btn-primary' : ''}`}>
                    {cta}
                  </Link>
                ) : (
                  <button type="button" className="btn btn-sm" onClick={openSupport}>
                    {cta}
                  </button>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}

      {d.projects.length > 0 && (
        <section>
          <h2 className="dash-title">Your projects</h2>
          <div className="project-cards">
            {d.projects.map((p) => (
              <ProjectCard key={p.id} p={p} />
            ))}
          </div>
        </section>
      )}

      <div className="dash-cols">
        {d.inquiries.length > 0 && (
          <section className="card">
            <div className="card-head">
              <h2>Your inquiries</h2>
              <Link to="/app/inquiries" className="btn btn-sm btn-ghost">
                All
              </Link>
            </div>
            <div className="list">
              {d.inquiries.slice(0, 5).map((i) => (
                <Link key={i.id} to={`/app/inquiries/${i.id}`} className="list-item">
                  <div className="grow">
                    <div className="list-title">{i.businessName ?? i.name}</div>
                    <div className="list-sub">
                      <span className="mono">{i.ref}</span> · sent {ago(i.createdAt)}
                    </div>
                  </div>
                  <Status value={i.status} />
                </Link>
              ))}
            </div>
          </section>
        )}
        <section className="card card-pad help-card">
          <Icon name="chat" size={22} />
          <h2>Questions? Message the team</h2>
          <p className="muted">
            Ideas, changes, or something that isn’t working. The whole team sees this chat.
          </p>
          <button type="button" className="btn btn-primary" onClick={openSupport}>
            {d.supportChatId ? 'Open chat' : 'Start a chat'}
          </button>
        </section>
      </div>

      <section>
        <div className="row-between dash-title-row">
          <h2 className="dash-title">Saved templates</h2>
          <Link to="/templates" className="btn btn-sm btn-ghost">
            Browse all
          </Link>
        </div>
        {d.saved.length ? (
          <div className="tgrid">
            {d.saved.map((t) => (
              <TemplateCard key={t.id} t={t} />
            ))}
          </div>
        ) : (
          <div className="card">
            <Empty
              icon="bookmark"
              title="No saved templates yet"
              action={
                <Link to="/templates" className="btn">
                  Browse templates
                </Link>
              }
            >
              Tap the bookmark on any template to keep it here.
            </Empty>
          </div>
        )}
      </section>
    </div>
  )
}

export function ProjectCard({ p }: { p: Project }) {
  const d = due(p.dueDate)
  return (
    <Link to={`/app/projects/${p.id}`} className="project-card card">
      <div className="row-between">
        <Status value={p.status} />
        {d && <span className={`faint ${d.overdue ? 'text-bad' : ''}`}>Due {d.label}</span>}
      </div>
      <h3>{p.name}</h3>
      {p.clientName && <p className="faint">{p.clientCompany || p.clientName}</p>}
      <div className="project-progress">
        <Progress value={p.progress} />
        <span className="mono faint">{p.progress}%</span>
      </div>
      {p.openTasks !== undefined && (
        <p className="faint">
          {p.openTasks} open task{p.openTasks === 1 ? '' : 's'}
        </p>
      )}
    </Link>
  )
}

function Tile({
  label,
  hint,
  value,
  to,
  tone,
}: {
  label: string
  hint: string
  value: number
  to: string
  tone?: 'accent' | 'bad'
}) {
  return (
    <Link to={to} className={`tile card ${tone && value ? `tile-${tone}` : ''}`}>
      <span className="tile-value">{value}</span>
      <span className="tile-label">{label}</span>
      <span className="tile-hint">{hint}</span>
    </Link>
  )
}

function TeamDashboard({ d }: { d: TeamHome }) {
  const c = d.counts
  const n = (v: number | undefined) => v ?? 0
  return (
    <div className="dash">
      <div className="tiles">
        <Tile
          label="New inquiries"
          hint={n(c.new_inquiries) ? 'Waiting for a first reply' : 'Nothing new'}
          value={n(c.new_inquiries)}
          to="/app/inquiries?status=new"
          tone="accent"
        />
        <Tile
          label="Open inquiries"
          hint="Still being talked through"
          value={n(c.open_inquiries)}
          to="/app/inquiries"
        />
        <Tile
          label="Active projects"
          hint="Not launched yet"
          value={n(c.active_projects)}
          to="/app/projects"
        />
        <Tile
          label="My open tasks"
          hint="Assigned to you"
          value={n(c.my_open_tasks)}
          to="/app/tasks"
        />
        <Tile
          label="Overdue tasks"
          hint={n(c.my_overdue) ? 'Past their due date' : 'All on time'}
          value={n(c.my_overdue)}
          to="/app/tasks"
          tone="bad"
        />
        <Tile label="Clients" hint="Client accounts" value={n(c.clients)} to="/app/clients" />
      </div>

      <div className="dash-grid">
        <section className="card dash-card">
          <div className="card-head">
            <h2>My tasks</h2>
            <Link to="/app/tasks" className="btn btn-sm">
              View all ({d.myTasks.length})
            </Link>
          </div>
          {d.myTasks.length ? (
            <div className="list">
              {d.myTasks.map((t) => {
                const dd = due(t.dueDate)
                return (
                  <Link
                    key={t.id}
                    to={`/app/projects/${t.projectId}?tab=tasks&task=${t.id}`}
                    className="list-item"
                  >
                    <span className={`prio prio-${t.priority}`} title={t.priority} />
                    <div className="grow">
                      <div className="list-title">{t.title}</div>
                      <div className="list-sub">{t.projectName}</div>
                    </div>
                    {dd && (
                      <span
                        className={`nowrap faint ${dd.overdue ? 'text-bad' : dd.soon ? 'text-warn' : ''}`}
                      >
                        {dd.relative}
                      </span>
                    )}
                  </Link>
                )
              })}
            </div>
          ) : (
            <div className="dash-empty">
              <Empty icon="check" title="All tasks done">
                Nothing is assigned to you right now. Take a breather or start something new.
              </Empty>
            </div>
          )}
        </section>

        <section className="card dash-card">
          <div className="card-head">
            <h2>Projects in progress</h2>
            <Link to="/app/projects?new=1" className="btn btn-sm">
              <Icon name="plus" size={14} />
              Add project
            </Link>
          </div>
          {d.projects.length ? (
            <div className="list">
              {d.projects.map((p) => {
                const dd = due(p.dueDate)
                return (
                  <Link key={p.id} to={`/app/projects/${p.id}`} className="list-item dash-project">
                    <div className="grow">
                      <div className="row-between">
                        <span className="list-title">{p.name}</span>
                        <Status value={p.status} />
                      </div>
                      <div className="list-sub">
                        {p.clientCompany || p.clientName || 'No client yet'}
                        {dd && (
                          <span className={dd.overdue ? 'text-bad' : ''}> · due {dd.label}</span>
                        )}
                      </div>
                      <div className="project-progress">
                        <Progress value={p.progress} />
                        <span className="mono faint">{p.progress}%</span>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          ) : (
            <div className="dash-empty">
              <Empty icon="folder" title="No active projects yet">
                Create a project to keep its milestones, tasks and client feedback in one place.
              </Empty>
              <div className="dash-tip">
                <div className="row-between">
                  <strong>Start from a template</strong>
                  <Link to="/app/templates" className="btn btn-sm">
                    Explore templates
                  </Link>
                </div>
                <p className="faint">
                  Pick a template, then turn a won inquiry into a project from its page.
                </p>
              </div>
            </div>
          )}
        </section>

        <div className="dash-side">
          <section className="card">
            <div className="card-head">
              <h2>Recent inquiries</h2>
              <Link to="/app/inquiries" className="link-accent">
                Inbox
              </Link>
            </div>
            {d.newInquiries.length || d.followUps.length ? (
              <div className="inq-cards">
                {d.newInquiries.map((i) => (
                  <Link key={i.id} to={`/app/inquiries/${i.id}`} className="inq-card">
                    <div className="row-between">
                      <span className="list-title">
                        {i.source === 'question' ? 'Question' : (i.websiteKind ?? 'Project')}
                        {' — '}
                        {i.name}
                      </span>
                      <Status value={i.status} />
                    </div>
                    <div className="row inq-meta">
                      <span className="ref-chip">{i.ref}</span>
                      <span className="faint">{dateShort(i.createdAt)}</span>
                    </div>
                    <div className="row-between faint">
                      <span>{i.businessName ?? i.email}</span>
                      <span>Needs a reply</span>
                    </div>
                  </Link>
                ))}
                {d.followUps.map((i) => (
                  <Link key={i.id} to={`/app/inquiries/${i.id}`} className="inq-card">
                    <div className="row-between">
                      <span className="list-title">{i.businessName ?? i.name}</span>
                      <Status value={i.status} />
                    </div>
                    <div className="row inq-meta">
                      <span className="ref-chip">{i.ref}</span>
                      <span className="faint row">
                        <Icon name="clock" size={13} /> Follow up today
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <Empty icon="inbox" title="Inbox is clear" />
            )}
          </section>

          <section className="card">
            <div className="card-head">
              <h2>Activity</h2>
            </div>
            {d.activity.length ? (
              <ul className="feed dash-feed" tabIndex={0} aria-label="Recent activity">
                {d.activity.map((a) => (
                  <li key={a.id}>
                    <span className="feed-dot" />
                    <div>
                      <p>{a.text}</p>
                      <Link to={`/app/projects/${a.projectId}`} className="faint">
                        {a.projectName} · {ago(a.createdAt)}
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty icon="list" title="Nothing yet" />
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

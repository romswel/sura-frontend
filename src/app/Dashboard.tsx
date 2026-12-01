import { Link, useNavigate } from 'react-router'
import { isStaff, useAuth } from '../lib/auth'
import { post, errorText } from '../lib/api'
import { useLoad, useTitle } from '../lib/hooks'
import { ago, due } from '../lib/format'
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
      <header className="page-head">
        <div>
          <p className="kicker">
            {new Date().toLocaleDateString(undefined, {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </p>
          <h1>
            {hello()}, {user!.name.split(' ')[0]}
          </h1>
        </div>
        {isStaff(user) ? (
          <div className="page-actions">
            <Link to="/app/projects?new=1" className="btn">
              <Icon name="plus" size={16} />
              New project
            </Link>
            <Link to="/app/inquiries" className="btn btn-primary">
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
  value,
  to,
  tone,
}: {
  label: string
  value: number
  to: string
  tone?: 'warn' | 'bad'
}) {
  return (
    <Link to={to} className={`tile card ${tone && value ? `tile-${tone}` : ''}`}>
      <span className="tile-value">{value}</span>
      <span className="tile-label">{label}</span>
    </Link>
  )
}

function TeamDashboard({ d }: { d: TeamHome }) {
  const c = d.counts
  return (
    <div className="dash">
      <div className="tiles">
        <Tile
          label="New inquiries"
          value={c.new_inquiries ?? 0}
          to="/app/inquiries?status=new"
          tone="warn"
        />
        <Tile label="Open inquiries" value={c.open_inquiries ?? 0} to="/app/inquiries" />
        <Tile label="Active projects" value={c.active_projects ?? 0} to="/app/projects" />
        <Tile label="My open tasks" value={c.my_open_tasks ?? 0} to="/app/tasks" />
        <Tile label="My overdue" value={c.my_overdue ?? 0} to="/app/tasks" tone="bad" />
        <Tile label="Clients" value={c.clients ?? 0} to="/app/clients" />
      </div>

      <div className="dash-cols">
        <section className="card">
          <div className="card-head">
            <h2>My tasks</h2>
            <Link to="/app/tasks" className="btn btn-sm btn-ghost">
              All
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
            <Empty icon="check" title="Nothing assigned to you" />
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h2>New inquiries</h2>
            <Link to="/app/inquiries?status=new" className="btn btn-sm btn-ghost">
              Inbox
            </Link>
          </div>
          {d.newInquiries.length ? (
            <div className="list">
              {d.newInquiries.map((i) => (
                <Link key={i.id} to={`/app/inquiries/${i.id}`} className="list-item">
                  <div className="grow">
                    <div className="list-title">{i.businessName ?? i.name}</div>
                    <div className="list-sub">
                      {i.source === 'question' ? 'Question' : (i.websiteKind ?? 'Project')} ·{' '}
                      {ago(i.createdAt)}
                    </div>
                  </div>
                  <span className="mono faint">{i.ref}</span>
                </Link>
              ))}
            </div>
          ) : (
            <Empty icon="inbox" title="Inbox is clear" />
          )}
          {d.followUps.length > 0 && (
            <>
              <div className="card-head card-subhead">
                <h3>Follow up today</h3>
              </div>
              <div className="list">
                {d.followUps.map((i) => (
                  <Link key={i.id} to={`/app/inquiries/${i.id}`} className="list-item">
                    <Icon name="clock" size={16} />
                    <span className="grow list-title">{i.businessName ?? i.name}</span>
                    <Status value={i.status} />
                  </Link>
                ))}
              </div>
            </>
          )}
        </section>
      </div>

      <div className="dash-cols">
        <section>
          <h2 className="dash-title">Projects in progress</h2>
          {d.projects.length ? (
            <div className="project-cards">
              {d.projects.map((p) => (
                <ProjectCard key={p.id} p={p} />
              ))}
            </div>
          ) : (
            <div className="card">
              <Empty icon="folder" title="No active projects" />
            </div>
          )}
        </section>
        <section className="card">
          <div className="card-head">
            <h2>Recent activity</h2>
          </div>
          {d.activity.length ? (
            <ul className="feed">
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
  )
}

import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { atLeast, useAuth } from '../lib/auth'
import { post, errorText } from '../lib/api'
import { useLoad, useTitle } from '../lib/hooks'
import { ago, dateLong, online } from '../lib/format'
import type { Inquiry, Project, Review } from '../lib/types'
import { Avatar, Back, CopyButton, Empty, Loaded, PageHead, Stars, Status } from '../ui/bits'
import { Dialog } from '../ui/Dialog'
import { Icon } from '../ui/Icon'
import { useFeedback } from '../ui/feedback'
import { Notes } from './Notes'
import { NewProject } from './Projects'
import { ProjectCard } from './Dashboard'

interface ClientRow {
  id: string
  name: string
  email: string
  phone: string | null
  company: string | null
  tone: number
  status: string
  projects: number
  inquiries: number
  createdAt: number
  lastSeenAt: number | null
}

export function ClientList() {
  useTitle('Clients')
  const [q, setQ] = useState('')
  const state = useLoad<{ clients: ClientRow[] }>(
    `/clients${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`,
  )
  const navigate = useNavigate()
  const { user } = useAuth()
  const [invite, setInvite] = useState<string | null>(null)
  const { toast } = useFeedback()
  return (
    <div className="app-page">
      <PageHead
        title="Clients"
        actions={
          atLeast(user, 'admin') && (
            <button
              type="button"
              className="btn"
              onClick={async () => {
                try {
                  const r = await post<{ path: string }>('/admin/invites', { role: 'client' })
                  setInvite(`${location.origin}${r.path}`)
                } catch (err) {
                  toast(errorText(err), 'bad')
                }
              }}
            >
              <Icon name="link" size={15} />
              Invite a client
            </button>
          )
        }
      >
        Everyone with a client account, newest first.
      </PageHead>
      <div className="toolbar">
        <div className="search grow">
          <Icon name="search" size={16} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, email or business"
            aria-label="Search clients"
          />
        </div>
      </div>
      <Loaded state={state}>
        {({ clients }) =>
          clients.length ? (
            <div className="card table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Client</th>
                    <th>Business</th>
                    <th>Inquiries</th>
                    <th>Projects</th>
                    <th>Last seen</th>
                  </tr>
                </thead>
                <tbody>
                  {clients.map((c) => (
                    <tr
                      key={c.id}
                      className="clickable"
                      onClick={() => navigate(`/app/clients/${c.id}`)}
                    >
                      <td>
                        <div className="row" style={{ flexWrap: 'nowrap' }}>
                          <Avatar name={c.name} tone={c.tone} size={32} lastSeen={c.lastSeenAt} />
                          <div>
                            <Link
                              to={`/app/clients/${c.id}`}
                              className="list-title"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {c.name}
                            </Link>
                            <div className="list-sub">{c.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>{c.company ?? <span className="faint">—</span>}</td>
                      <td>{c.inquiries}</td>
                      <td>{c.projects}</td>
                      <td className="faint nowrap">
                        {online(c.lastSeenAt)
                          ? 'Online'
                          : c.lastSeenAt
                            ? ago(c.lastSeenAt)
                            : 'Never'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="card">
              <Empty icon="users" title={q ? 'No one matches that' : 'No clients yet'}>
                People who sign up on the website show up here.
              </Empty>
            </div>
          )
        }
      </Loaded>
      <Dialog open={Boolean(invite)} onClose={() => setInvite(null)} title="Client invite link">
        <div className="stack-sm">
          <code className="code-box break">{invite}</code>
          <CopyButton text={invite ?? ''} label="Copy link" />
          <p className="faint">
            Works once, for 7 days. Send it however you talk to them: Messenger, SMS, email.
          </p>
        </div>
      </Dialog>
    </div>
  )
}

interface ClientBundle {
  client: ClientRow
  projects: Project[]
  inquiries: Inquiry[]
  supportChatId: string | null
  reviews: Review[]
}

export function ClientDetail() {
  const { id } = useParams()
  const state = useLoad<ClientBundle>(`/clients/${id}`)
  const navigate = useNavigate()
  const { toast } = useFeedback()
  const [newProject, setNewProject] = useState(false)
  useTitle(state.data?.client.name ?? 'Client')
  const openChat = async () => {
    try {
      const r = await post<{ id: string }>(`/clients/${id}/chat`)
      navigate(`/app/messages/${r.id}`)
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }
  return (
    <div className="app-page">
      <Back to="/app/clients" label="Clients" />
      <Loaded state={state}>
        {({ client: c, projects, inquiries, reviews }) => (
          <>
            <header className="page-head">
              <div className="row" style={{ flexWrap: 'nowrap', gap: 16 }}>
                <Avatar name={c.name} tone={c.tone} size={56} lastSeen={c.lastSeenAt} />
                <div>
                  <h1>{c.name}</h1>
                  <p className="page-sub">
                    {c.company ?? 'No business name'} · joined {dateLong(c.createdAt)}
                    {c.status === 'suspended' && <span className="pill pill-bad"> Paused</span>}
                  </p>
                </div>
              </div>
              <div className="page-actions">
                <button type="button" className="btn" onClick={openChat}>
                  <Icon name="chat" size={16} />
                  Message
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setNewProject(true)}
                >
                  <Icon name="plus" size={16} />
                  New project
                </button>
              </div>
            </header>
            <div className="two-col">
              <div className="stack">
                <section>
                  <h2 className="dash-title">Projects</h2>
                  {projects.length ? (
                    <div className="project-cards">
                      {projects.map((p) => (
                        <ProjectCard key={p.id} p={p} />
                      ))}
                    </div>
                  ) : (
                    <div className="card">
                      <Empty icon="folder" title="No projects yet" />
                    </div>
                  )}
                </section>
                <section className="card">
                  <div className="card-head">
                    <h2>Inquiries</h2>
                  </div>
                  {inquiries.length ? (
                    <div className="list">
                      {inquiries.map((i) => (
                        <Link key={i.id} to={`/app/inquiries/${i.id}`} className="list-item">
                          <div className="grow">
                            <div className="list-title">{i.businessName}</div>
                            <div className="list-sub">
                              <span className="mono">{i.ref}</span> · {ago(i.createdAt)}
                            </div>
                          </div>
                          <Status value={i.status} />
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <Empty icon="inbox" title="No inquiries" />
                  )}
                </section>
                {reviews.length > 0 && (
                  <section className="card card-pad stack-sm">
                    <h2 className="card-title">Their reviews</h2>
                    {reviews.map((r) => (
                      <div key={r.id}>
                        <Stars value={r.rating} size={14} /> <Status value={r.status} />
                        <p className="muted pre">{r.body}</p>
                      </div>
                    ))}
                  </section>
                )}
              </div>
              <div className="stack">
                <section className="card card-pad stack-sm">
                  <h2 className="card-title">Contact</h2>
                  <a className="channel" href={`mailto:${c.email}`}>
                    <Icon name="mail" size={16} />
                    <span className="break">{c.email}</span>
                  </a>
                  {c.phone && (
                    <a className="channel" href={`tel:${c.phone}`}>
                      <Icon name="phone" size={16} />
                      {c.phone}
                    </a>
                  )}
                  <p className="faint">Last seen {c.lastSeenAt ? ago(c.lastSeenAt) : 'never'}</p>
                </section>
                <Notes type="client" id={c.id} />
              </div>
            </div>
            <NewProject open={newProject} onClose={() => setNewProject(false)} clientId={c.id} />
          </>
        )}
      </Loaded>
    </div>
  )
}

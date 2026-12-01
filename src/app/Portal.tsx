import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router'
import { atLeast, isStaff, useAuth } from '../lib/auth'
import { get, post } from '../lib/api'
import { useInterval } from '../lib/hooks'
import { ago, ROLE_LABEL } from '../lib/format'
import type { Notification, User } from '../lib/types'
import { Brand } from '../ui/Brand'
import { Icon, type IconName } from '../ui/Icon'
import { Avatar, Spinner } from '../ui/bits'
import { useFeedback } from '../ui/feedback'
import { ThemeSwitch } from '../site/Layout'
import { Dashboard } from './Dashboard'
import { InquiryList, InquiryDetail, InquiryNew } from './Inquiries'
import { ProjectList } from './Projects'
import { ProjectPage } from './Project'
import { Messages } from './Chat'
import { MyTasks } from './Tasks'
import { ClientList, ClientDetail } from './Clients'
import { TemplatesAdmin, TemplateEditor } from './TemplatesAdmin'
import { Content } from './Content'
import { Team } from './Team'
import { Overview, Accounts, AuditLog } from './Owner'
import { Settings, Notifications } from './Settings'
import { CommandPalette } from './CommandPalette'
import '../styles/app.css'
import '../styles/chat.css'

// ---- Badges: one cheap poll for unread chats and notifications --------------------------

interface Pulse {
  chats: number
  notifications: number
  refresh: () => void
}
const PulseContext = createContext<Pulse>({ chats: 0, notifications: 0, refresh: () => {} })
export const usePulse = () => useContext(PulseContext)

function PulseProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState({ chats: 0, notifications: 0 })
  const lastSeen = useRef<number | null>(null)
  const { toast } = useFeedback()
  const refresh = useCallback(async () => {
    try {
      const p = await get<{
        signedIn: boolean
        chats: number
        notifications: number
        latest: { id: number; title: string } | null
      }>('/pulse')
      if (!p.signedIn) return
      setState({ chats: p.chats, notifications: p.notifications })
      if (p.latest && lastSeen.current !== null && p.latest.id > lastSeen.current)
        toast(p.latest.title, 'info')
      lastSeen.current = Math.max(lastSeen.current ?? 0, p.latest?.id ?? 0)
      const total = p.chats + p.notifications
      document.title = document.title.replace(/^\(\d+\) /, '')
      if (total) document.title = `(${total}) ${document.title}`
    } catch {
      /* offline for a moment: try again next tick */
    }
  }, [toast])
  useEffect(() => {
    void refresh()
  }, [refresh])
  useInterval(refresh, 20_000)
  return <PulseContext.Provider value={{ ...state, refresh }}>{children}</PulseContext.Provider>
}

// ---- Navigation by role -----------------------------------------------------------------

type NavItem = {
  to: string
  label: string
  icon: IconName
  badge?: 'chats' | 'notifications'
  end?: boolean
}

function navFor(user: User): { title?: string; items: NavItem[] }[] {
  if (!isStaff(user))
    return [
      {
        items: [
          { to: '/app', label: 'Home', icon: 'home', end: true },
          { to: '/app/projects', label: 'My projects', icon: 'folder' },
          { to: '/app/inquiries', label: 'Inquiries', icon: 'inbox' },
          { to: '/app/messages', label: 'Messages', icon: 'chat', badge: 'chats' },
        ],
      },
    ]
  const groups: { title?: string; items: NavItem[] }[] = [
    {
      items: [
        { to: '/app', label: 'Home', icon: 'home', end: true },
        { to: '/app/inquiries', label: 'Inquiries', icon: 'inbox' },
        { to: '/app/clients', label: 'Clients', icon: 'users' },
        { to: '/app/projects', label: 'Projects', icon: 'folder' },
        { to: '/app/tasks', label: 'My tasks', icon: 'check' },
        { to: '/app/messages', label: 'Messages', icon: 'chat', badge: 'chats' },
      ],
    },
  ]
  if (atLeast(user, 'admin'))
    groups.push({
      title: 'Manage',
      items: [
        { to: '/app/templates', label: 'Templates', icon: 'layout' },
        { to: '/app/content', label: 'Website content', icon: 'megaphone' },
        { to: '/app/team', label: 'Team', icon: 'users' },
      ],
    })
  if (atLeast(user, 'superadmin'))
    groups.push({
      title: 'Owner',
      items: [
        { to: '/app/overview', label: 'Overview', icon: 'chart' },
        { to: '/app/accounts', label: 'Accounts', icon: 'shield' },
        { to: '/app/audit', label: 'Activity log', icon: 'list' },
      ],
    })
  return groups
}

function Sidebar({ user, onNavigate }: { user: User; onNavigate?: () => void }) {
  const pulse = usePulse()
  return (
    <nav className="side-nav" aria-label="Account">
      {navFor(user).map((g, i) => (
        <div key={i} className="side-group">
          {g.title && <p className="side-title">{g.title}</p>}
          {g.items.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className="side-link" onClick={onNavigate}>
              <Icon name={n.icon} size={18} />
              <span>{n.label}</span>
              {n.badge && pulse[n.badge] > 0 && (
                <span className="side-badge">{pulse[n.badge]}</span>
              )}
            </NavLink>
          ))}
        </div>
      ))}
      <div className="side-group side-bottom">
        {!isStaff(user) && (
          <Link to="/app/inquiries/new" className="btn btn-primary btn-block" onClick={onNavigate}>
            <Icon name="plus" size={16} />
            Start a project
          </Link>
        )}
        <Link to="/" className="side-link" onClick={onNavigate}>
          <Icon name="globe" size={18} />
          <span>View website</span>
        </Link>
        <NavLink to="/app/settings" className="side-link" onClick={onNavigate}>
          <Icon name="settings" size={18} />
          <span>Settings</span>
        </NavLink>
      </div>
    </nav>
  )
}

function Bell() {
  const pulse = usePulse()
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<Notification[] | null>(null)
  const navigate = useNavigate()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    get<{ notifications: Notification[] }>('/notifications').then((r) =>
      setItems(r.notifications.slice(0, 8)),
    )
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', esc)
    }
  }, [open])
  const openItem = async (n: Notification) => {
    setOpen(false)
    if (!n.read) await post('/notifications/read', { ids: [n.id] }).catch(() => {})
    pulse.refresh()
    if (n.link) navigate(n.link)
  }
  return (
    <div className="menu-wrap" ref={ref}>
      <button
        type="button"
        className={`icon-btn ${open ? 'on' : ''}`}
        aria-label={`Notifications${pulse.notifications ? `, ${pulse.notifications} new` : ''}`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name="bell" />
        {pulse.notifications > 0 && (
          <span className="badge-dot">{pulse.notifications > 9 ? '9+' : pulse.notifications}</span>
        )}
      </button>
      {open && (
        <div className="menu bell-menu">
          <div className="row-between bell-head">
            <strong>Notifications</strong>
            {pulse.notifications > 0 && (
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={async () => {
                  await post('/notifications/read', {})
                  setItems((list) => list?.map((n) => ({ ...n, read: true })) ?? null)
                  pulse.refresh()
                }}
              >
                Mark all read
              </button>
            )}
          </div>
          {!items ? (
            <Spinner />
          ) : items.length ? (
            items.map((n) => (
              <button
                key={n.id}
                type="button"
                className={`note-item ${n.read ? '' : 'unread'}`}
                onClick={() => openItem(n)}
              >
                <span className="note-dot" />
                <span className="grow">
                  <span className="note-title">{n.title}</span>
                  {n.body && <span className="note-body">{n.body}</span>}
                  <span className="note-time">{ago(n.createdAt)}</span>
                </span>
              </button>
            ))
          ) : (
            <p className="muted bell-empty">You’re all caught up.</p>
          )}
          <Link
            to="/app/notifications"
            className="menu-item bell-all"
            onClick={() => setOpen(false)}
          >
            See all
          </Link>
        </div>
      )}
    </div>
  )
}

function UserMenu({ user }: { user: User }) {
  const { signOut } = useAuth()
  const { confirm } = useFeedback()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])
  return (
    <div className="menu-wrap" ref={ref}>
      <button
        type="button"
        className="user-btn"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Account menu"
      >
        <Avatar name={user.name} tone={user.tone} size={32} />
      </button>
      {open && (
        <div className="menu">
          <div className="menu-label">
            <strong className="menu-name">{user.name}</strong>
            <br />
            {ROLE_LABEL[user.role]}
            {user.company ? ` · ${user.company}` : ''}
          </div>
          <div className="menu-sep" />
          <Link to="/app/settings" className="menu-item" onClick={() => setOpen(false)}>
            <Icon name="settings" size={16} />
            Settings
          </Link>
          <Link to="/" className="menu-item" onClick={() => setOpen(false)}>
            <Icon name="globe" size={16} />
            View website
          </Link>
          <div className="menu-sep" />
          <button
            type="button"
            className="menu-item"
            onClick={async () => {
              setOpen(false)
              if (
                await confirm({
                  title: 'Sign out?',
                  body: 'Anything you were typing on this device will be cleared.',
                  confirm: 'Sign out',
                })
              ) {
                await signOut()
                navigate('/')
              }
            }}
          >
            <Icon name="logout" size={16} />
            Sign out
          </button>
        </div>
      )}
    </div>
  )
}

function BottomTabs({ user, onMenu }: { user: User; onMenu: () => void }) {
  const pulse = usePulse()
  const staff = isStaff(user)
  const tabs: NavItem[] = [
    { to: '/app', label: 'Home', icon: 'home', end: true },
    { to: '/app/projects', label: 'Projects', icon: 'folder' },
    staff
      ? { to: '/app/inquiries', label: 'Inquiries', icon: 'inbox' }
      : { to: '/app/inquiries/new', label: 'New', icon: 'plus' },
    { to: '/app/messages', label: 'Messages', icon: 'chat', badge: 'chats' },
  ]
  return (
    <nav className="bottom-tabs" aria-label="Quick">
      {tabs.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.end || t.to === '/app/inquiries/new'}>
          <span className="bottom-icon">
            <Icon name={t.icon} size={20} />
            {t.badge && pulse[t.badge] > 0 && <span className="badge-dot">{pulse[t.badge]}</span>}
          </span>
          {t.label}
        </NavLink>
      ))}
      <button type="button" onClick={onMenu}>
        <span className="bottom-icon">
          <Icon name="menu" size={20} />
        </span>
        More
      </button>
    </nav>
  )
}

function Shell({ user, children }: { user: User; children: ReactNode }) {
  const [drawer, setDrawer] = useState(false)
  const [palette, setPalette] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => {
    setDrawer(false)
    window.scrollTo(0, 0)
  }, [pathname])
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPalette((p) => !p)
      }
    }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [])
  const chatOpen = /^\/app\/messages\/.+/.test(pathname)
  return (
    <div className={`portal ${chatOpen ? 'portal-chat-open' : ''}`}>
      <a className="skip-link" href="#app-main">
        Skip to content
      </a>
      <aside className="portal-side">
        <div className="portal-brand">
          <Brand to="/app" />
          <span className="role-chip">{ROLE_LABEL[user.role]}</span>
        </div>
        <Sidebar user={user} />
      </aside>
      {drawer && (
        <div className="drawer-scrim" onClick={() => setDrawer(false)}>
          <aside className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="portal-brand">
              <Brand to="/app" />
              <button
                type="button"
                className="icon-btn"
                onClick={() => setDrawer(false)}
                aria-label="Close menu"
              >
                <Icon name="x" />
              </button>
            </div>
            <Sidebar user={user} onNavigate={() => setDrawer(false)} />
          </aside>
        </div>
      )}
      <div className="portal-main">
        <header className="portal-top">
          <button
            type="button"
            className="icon-btn portal-menu"
            onClick={() => setDrawer(true)}
            aria-label="Open menu"
          >
            <Icon name="menu" />
          </button>
          <span className="portal-top-brand">
            <Brand to="/app" compact />
          </span>
          <button type="button" className="jump" onClick={() => setPalette(true)}>
            <Icon name="search" size={16} />
            <span>Jump to…</span>
            <span className="kbd">Ctrl K</span>
          </button>
          <div className="row portal-top-actions">
            <ThemeSwitch compact />
            <Bell />
            <UserMenu user={user} />
          </div>
        </header>
        <main id="app-main" className="portal-content" tabIndex={-1}>
          {children}
        </main>
      </div>
      <BottomTabs user={user} onMenu={() => setDrawer(true)} />
      <CommandPalette open={palette} onClose={() => setPalette(false)} user={user} />
    </div>
  )
}

function Need({ role, children }: { role: User['role']; children: ReactNode }) {
  const { user } = useAuth()
  return atLeast(user, role) ? <>{children}</> : <Navigate to="/app" replace />
}

export default function Portal() {
  const { user, ready } = useAuth()
  const { pathname, search } = useLocation()
  if (!ready) return <Spinner />
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(pathname + search)}`} replace />
  return (
    <PulseProvider>
      <Shell user={user}>
        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="inquiries" element={<InquiryList />} />
          <Route path="inquiries/new" element={<InquiryNew />} />
          <Route path="inquiries/:id" element={<InquiryDetail />} />
          <Route path="projects" element={<ProjectList />} />
          <Route path="projects/:id" element={<ProjectPage />} />
          <Route path="messages" element={<Messages />} />
          <Route path="messages/:id" element={<Messages />} />
          <Route
            path="tasks"
            element={
              <Need role="employee">
                <MyTasks />
              </Need>
            }
          />
          <Route
            path="clients"
            element={
              <Need role="employee">
                <ClientList />
              </Need>
            }
          />
          <Route
            path="clients/:id"
            element={
              <Need role="employee">
                <ClientDetail />
              </Need>
            }
          />
          <Route
            path="templates"
            element={
              <Need role="admin">
                <TemplatesAdmin />
              </Need>
            }
          />
          <Route
            path="templates/:id"
            element={
              <Need role="admin">
                <TemplateEditor />
              </Need>
            }
          />
          <Route
            path="content"
            element={
              <Need role="admin">
                <Content />
              </Need>
            }
          />
          <Route
            path="team"
            element={
              <Need role="admin">
                <Team />
              </Need>
            }
          />
          <Route
            path="overview"
            element={
              <Need role="superadmin">
                <Overview />
              </Need>
            }
          />
          <Route
            path="accounts"
            element={
              <Need role="superadmin">
                <Accounts />
              </Need>
            }
          />
          <Route
            path="audit"
            element={
              <Need role="superadmin">
                <AuditLog />
              </Need>
            }
          />
          <Route path="notifications" element={<Notifications />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Routes>
      </Shell>
    </PulseProvider>
  )
}

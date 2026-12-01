import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { atLeast, isStaff } from '../lib/auth'
import { get } from '../lib/api'
import type { ChatSummary, Project, User } from '../lib/types'
import { Icon, type IconName } from '../ui/Icon'

// Ctrl/⌘ + K: type a few letters to jump to a page, project or chat.

interface Item {
  label: string
  hint: string
  to: string
  icon: IconName
}

export function CommandPalette({
  open,
  onClose,
  user,
}: {
  open: boolean
  onClose: () => void
  user: User
}) {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const [extra, setExtra] = useState<Item[]>([])
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    setQ('')
    setActive(0)
    window.setTimeout(() => input.current?.focus(), 10)
    Promise.all([
      get<{ projects: Project[] }>('/projects'),
      get<{ chats: ChatSummary[] }>('/chats'),
    ])
      .then(([p, c]) =>
        setExtra([
          ...p.projects.map((x) => ({
            label: x.name,
            hint: 'Project',
            to: `/app/projects/${x.id}`,
            icon: 'folder' as IconName,
          })),
          ...c.chats
            .slice(0, 40)
            .map((x) => ({
              label: x.title,
              hint: 'Chat',
              to: `/app/messages/${x.id}`,
              icon: 'chat' as IconName,
            })),
        ]),
      )
      .catch(() => setExtra([]))
  }, [open])

  const pages = useMemo(() => {
    const list: Item[] = [
      { label: 'Home', hint: 'Page', to: '/app', icon: 'home' },
      { label: 'Projects', hint: 'Page', to: '/app/projects', icon: 'folder' },
      { label: 'Inquiries', hint: 'Page', to: '/app/inquiries', icon: 'inbox' },
      { label: 'Messages', hint: 'Page', to: '/app/messages', icon: 'chat' },
      { label: 'Notifications', hint: 'Page', to: '/app/notifications', icon: 'bell' },
      { label: 'Settings', hint: 'Page', to: '/app/settings', icon: 'settings' },
      { label: 'Template store', hint: 'Website', to: '/templates', icon: 'layout' },
    ]
    if (!isStaff(user))
      list.push({
        label: 'Start a project',
        hint: 'Action',
        to: '/app/inquiries/new',
        icon: 'plus',
      })
    if (isStaff(user))
      list.push(
        { label: 'My tasks', hint: 'Page', to: '/app/tasks', icon: 'check' },
        { label: 'Clients', hint: 'Page', to: '/app/clients', icon: 'users' },
        { label: 'New project', hint: 'Action', to: '/app/projects?new=1', icon: 'plus' },
      )
    if (atLeast(user, 'admin'))
      list.push(
        { label: 'Templates (manage)', hint: 'Admin', to: '/app/templates', icon: 'layout' },
        { label: 'New template', hint: 'Action', to: '/app/templates/new', icon: 'plus' },
        { label: 'Website content', hint: 'Admin', to: '/app/content', icon: 'megaphone' },
        { label: 'Write an update post', hint: 'Admin', to: '/app/content', icon: 'megaphone' },
        { label: 'Contact details', hint: 'Admin', to: '/app/content?tab=settings', icon: 'phone' },
        { label: 'Team', hint: 'Admin', to: '/app/team', icon: 'users' },
      )
    if (atLeast(user, 'superadmin'))
      list.push(
        { label: 'Overview', hint: 'Owner', to: '/app/overview', icon: 'chart' },
        { label: 'Accounts', hint: 'Owner', to: '/app/accounts', icon: 'shield' },
        { label: 'Activity log', hint: 'Owner', to: '/app/audit', icon: 'list' },
      )
    return list
  }, [user])

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const all = [...pages, ...extra]
    if (!needle) return pages.slice(0, 9)
    return all.filter((i) => i.label.toLowerCase().includes(needle)).slice(0, 12)
  }, [q, pages, extra])

  if (!open) return null
  const go = (i: Item | undefined) => {
    if (!i) return
    onClose()
    navigate(i.to)
  }
  return (
    <div className="palette-scrim" onMouseDown={onClose}>
      <div
        className="palette"
        role="dialog"
        aria-label="Jump to"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="palette-input">
          <Icon name="search" size={17} />
          <input
            ref={input}
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setActive(0)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose()
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setActive((a) => Math.min(a + 1, results.length - 1))
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault()
                setActive((a) => Math.max(a - 1, 0))
              }
              if (e.key === 'Enter') go(results[active])
            }}
            placeholder="Go to a page, project or chat"
            aria-label="Search"
          />
          <span className="kbd">Esc</span>
        </div>
        <ul className="palette-list" role="listbox">
          {results.map((r, i) => (
            <li key={`${r.to}-${r.label}`} role="option" aria-selected={i === active}>
              <button
                type="button"
                className={i === active ? 'on' : ''}
                onMouseEnter={() => setActive(i)}
                onClick={() => go(r)}
              >
                <Icon name={r.icon} size={16} />
                <span className="grow">{r.label}</span>
                <span className="faint">{r.hint}</span>
              </button>
            </li>
          ))}
          {!results.length && <li className="palette-empty faint">Nothing matches “{q}”.</li>}
        </ul>
      </div>
    </div>
  )
}

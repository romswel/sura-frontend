import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { Brand, Mark } from '../ui/Brand'
import { Icon } from '../ui/Icon'
import { useAuth } from '../lib/auth'
import { useLoad, useSeen } from '../lib/hooks'
import { useTheme, type ThemeChoice } from '../lib/theme'
import type { Settings } from '../lib/types'

// Site-wide settings (contacts, announcement, inquiry choices), loaded once.
const SiteContext = createContext<{ settings: Settings | null; reload: () => void }>({
  settings: null,
  reload: () => {},
})

export function SiteProvider({ children }: { children: ReactNode }) {
  const { data, reload } = useLoad<Settings>('/public/site')
  return <SiteContext.Provider value={{ settings: data, reload }}>{children}</SiteContext.Provider>
}
export const useSite = () => useContext(SiteContext)

const NAV = [
  { to: '/templates', label: 'Templates' },
  { to: '/services', label: 'What we do' },
  { to: '/about', label: 'About' },
  { to: '/reviews', label: 'Reviews' },
  { to: '/faq', label: 'FAQ' },
  { to: '/updates', label: 'Updates' },
]

// The middle of the button, so the new theme spreads from it even when it's used by keyboard.
const clickPoint = (e: { currentTarget: Element }) => {
  const r = e.currentTarget.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
}

export function ThemeSwitch({ compact = false }: { compact?: boolean }) {
  const [choice, setChoice] = useTheme()
  const order: ThemeChoice[] = ['dark', 'light', 'system']
  const next = order[(order.indexOf(choice) + 1) % order.length]!
  const icon = choice === 'dark' ? 'moon' : choice === 'light' ? 'sun' : 'monitor'
  const label = choice === 'dark' ? 'Dark' : choice === 'light' ? 'Light' : 'Match device'
  if (compact)
    return (
      <button
        type="button"
        className="icon-btn"
        onClick={(e) => setChoice(next, clickPoint(e))}
        aria-label={`Theme: ${label}. Switch to ${next}.`}
        title={`Theme: ${label}`}
      >
        <Icon name={icon} />
      </button>
    )
  return (
    <div className="seg" role="radiogroup" aria-label="Theme">
      {order.map((o) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={choice === o}
          className={choice === o ? 'on' : ''}
          onClick={(e) => setChoice(o, clickPoint(e))}
        >
          <Icon name={o === 'dark' ? 'moon' : o === 'light' ? 'sun' : 'monitor'} size={15} />
          <span>{o === 'system' ? 'Auto' : o === 'dark' ? 'Dark' : 'Light'}</span>
        </button>
      ))}
    </div>
  )
}

function Header() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 8)
    fn()
    window.addEventListener('scroll', fn, { passive: true })
    return () => window.removeEventListener('scroll', fn)
  }, [])
  useEffect(() => {
    if (!open) return
    const fn = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', fn)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', fn)
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <header className={`site-header ${scrolled ? 'scrolled' : ''}`}>
      <div className="site-header-inner">
        <Brand />
        <nav className="site-nav" aria-label="Main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to}>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="site-header-actions">
          <ThemeSwitch compact />
          {user ? (
            <Link to="/app" className="btn btn-sm">
              <Icon name="user" size={15} />
              <span className="hide-sm">My account</span>
            </Link>
          ) : (
            <Link to="/login" className="btn btn-sm btn-ghost hide-sm">
              Sign in
            </Link>
          )}
          <Link to="/contact" className="btn btn-sm btn-primary hide-sm">
            <Icon name="rocket" size={15} />
            Start a project
          </Link>
          <button
            type="button"
            className="icon-btn menu-toggle"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((o) => !o)}
          >
            <Icon name={open ? 'x' : 'menu'} />
          </button>
        </div>
      </div>
      {open && (
        <div className="mobile-nav" id="mobile-nav">
          <nav aria-label="Mobile">
            <NavLink to="/" end>
              Home
            </NavLink>
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to}>
                {n.label}
              </NavLink>
            ))}
            <NavLink to="/contact">Contact</NavLink>
          </nav>
          <div className="mobile-nav-foot">
            <Link to="/contact" className="btn btn-primary btn-lg btn-block">
              Start a project
            </Link>
            {user ? (
              <Link to="/app" className="btn btn-lg btn-block">
                My account
              </Link>
            ) : (
              <Link to="/login" className="btn btn-lg btn-block">
                Sign in
              </Link>
            )}
            <ThemeSwitch />
          </div>
        </div>
      )}
    </header>
  )
}

function Footer() {
  const { settings } = useSite()
  const c = settings?.contact
  const socials = c
    ? (
        [
          ['Facebook', c.facebook],
          ['Instagram', c.instagram],
          ['TikTok', c.tiktok],
        ] as const
      ).filter(([, v]) => v)
    : []
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-brand">
          <Mark size={34} />
          <p>
            Websites for businesses that aren’t online yet, and for the ones that outgrew their
            store builder.
          </p>
          <ThemeSwitch />
        </div>
        <div className="footer-cols">
          <div>
            <h4>Explore</h4>
            <Link to="/templates">Templates</Link>
            <Link to="/services">What we do</Link>
            <Link to="/reviews">Reviews</Link>
            <Link to="/updates">Updates</Link>
          </div>
          <div>
            <h4>Sura</h4>
            <Link to="/about">About us</Link>
            <Link to="/faq">FAQ</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/privacy">Privacy</Link>
          </div>
          <div>
            <h4>Reach us</h4>
            {c?.email && <a href={`mailto:${c.email}`}>{c.email}</a>}
            {c?.phone && <a href={`tel:${c.phone.replace(/[^\d+]/g, '')}`}>{c.phone}</a>}
            {socials.map(([label, href]) => (
              <a key={label} href={href} target="_blank" rel="noreferrer">
                {label}
              </a>
            ))}
            <Link to="/contact">Send us a message</Link>
          </div>
        </div>
      </div>
      <div className="site-footer-base">
        <span>© {new Date().getFullYear()} Sura</span>
        <Link to="/login">Team sign in</Link>
      </div>
    </footer>
  )
}

function Announcement() {
  const { settings } = useSite()
  const text = settings?.site.announcement
  const key = `sura.announce.${text ?? ''}`
  const [hidden, setHidden] = useState(() => {
    try {
      return sessionStorage.getItem(key) === '1'
    } catch {
      return false
    }
  })
  if (!text || hidden) return null
  return (
    <div className="announce">
      <Icon name="megaphone" size={15} />
      <span>{text}</span>
      <button
        type="button"
        className="icon-btn"
        aria-label="Hide announcement"
        onClick={() => {
          setHidden(true)
          try {
            sessionStorage.setItem(key, '1')
          } catch {
            /* ignore */
          }
        }}
      >
        <Icon name="x" size={15} />
      </button>
    </div>
  )
}

export function SiteLayout() {
  return (
    <div className="site">
      <Announcement />
      <Header />
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}

/** Section title used across public pages: small index label, then the heading. */
export function SectionHead({
  index,
  kicker,
  title,
  children,
  action,
}: {
  index?: string
  kicker: string
  title: string
  children?: ReactNode
  action?: ReactNode
}) {
  const [ref, seen] = useSeen<HTMLDivElement>()
  return (
    <div ref={ref} className={`section-head reveal${seen ? ' on' : ''}`}>
      <div>
        <p className="kicker">
          {index && <span className="kicker-index">{index}</span>}
          {kicker}
        </p>
        <h2>{title}</h2>
        {children && <p className="section-lead">{children}</p>}
      </div>
      {action}
    </div>
  )
}

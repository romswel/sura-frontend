import { Link } from 'react-router'
import { useTitle } from '../lib/hooks'
import { Icon, type IconName } from '../ui/Icon'
import { SectionHead } from './Layout'
import { Watermark } from './Watermark'

const SERVICES: { icon: IconName; title: string; text: string; points: string[] }[] = [
  {
    icon: 'globe',
    title: 'Business websites',
    text: 'A clean site that tells people who you are, what you offer and how to reach you.',
    points: [
      'Home, about, services and contact pages',
      'Click-to-call, chat and map buttons',
      'Shows up properly when shared on social media',
    ],
  },
  {
    icon: 'store',
    title: 'Online stores',
    text: 'A catalog customers can search and filter, with order requests that come straight to you.',
    points: [
      'Products with photos, prices and stock',
      'Search, categories and filters',
      'Order requests now, online payment when you’re ready',
    ],
  },
  {
    icon: 'calendar',
    title: 'Booking and reservations',
    text: 'For salons, clinics, tutors, resorts and anyone who works by appointment.',
    points: [
      'Services, prices and staff',
      'Pick a service and a time',
      'Requests you confirm by text or chat',
    ],
  },
  {
    icon: 'file',
    title: 'Menus and catalogs',
    text: 'Cafés, restaurants and food sellers get a menu that’s easy to read and easy to update.',
    points: ['Categories and prices', 'Opening hours and directions', 'Order by chat or phone'],
  },
  {
    icon: 'wrench',
    title: 'Custom features',
    text: 'Something no template has? Quote forms, member areas, simple dashboards. Ask us.',
    points: ['Planned with you first', 'Built into the same site', 'Added any time after launch'],
  },
  {
    icon: 'shield',
    title: 'Care after launch',
    text: 'We don’t disappear after the site goes live. Message us when something needs changing.',
    points: [
      'Fixes and small updates',
      'New pages and features',
      'Your logins kept safe in one place',
    ],
  },
]

const INCLUDED = [
  ['Works on every screen', 'Phones first, then tablets and computers.'],
  ['Your own account', 'Progress, previews, chat and approvals in one place.'],
  ['Plain pricing', 'A written quote before work starts. You accept it from your account.'],
  ['Basic search setup', 'Titles, descriptions and share images set up properly.'],
  ['You own it', 'Domain, content and logins are yours, and stay yours.'],
  ['Changes as you go', 'Ask for changes on the preview before anything goes live.'],
]

const PORTAL: [IconName, string, string][] = [
  ['chat', 'Project chat', 'Talk to the people building your site, not a ticket system.'],
  ['chart', 'Progress', 'See which stage you’re in and what’s next.'],
  ['monitor', 'Live preview', 'Open your site as it’s being built, on your phone or computer.'],
  ['check', 'Approvals', 'Say yes to a design, or tell us what to change.'],
  ['list', 'Scope', 'The list of pages and features you agreed on. Ask for more any time.'],
  ['key', 'Logins vault', 'Your domain, hosting and email logins, stored encrypted.'],
]

export function Services() {
  useTitle('What we do')
  return (
    <Watermark>
      <div className="wrap page">
        <header className="page-hero">
          <p className="kicker">What we do</p>
          <h1 className="display-sm">We build the website. You run the business.</h1>
          <p className="section-lead">
            Most of our work is for small businesses getting online for the first time. Here’s what
            we can make, and what every project comes with.
          </p>
        </header>

        <section className="services">
          {SERVICES.map((s) => (
            <article key={s.title} className="service card card-pad rise">
              <span className="perk-icon">
                <Icon name={s.icon} size={20} />
              </span>
              <h3>{s.title}</h3>
              <p className="muted">{s.text}</p>
              <ul className="ticks">
                {s.points.map((p) => (
                  <li key={p}>
                    <Icon name="check" size={15} />
                    {p}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </section>

        <section className="section">
          <SectionHead index="01" kicker="In every project" title="What you always get" />
          <div className="included">
            {INCLUDED.map(([t, d]) => (
              <div key={t}>
                <h3>{t}</h3>
                <p className="muted">{d}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="section">
          <SectionHead
            index="02"
            kicker="Your Sura account"
            title="Follow your project from start to launch"
          >
            When we start working together you get a project page. Everything about your website
            lives there.
          </SectionHead>
          <div className="portal-grid">
            {PORTAL.map(([icon, t, d]) => (
              <div key={t} className="portal-item">
                <Icon name={icon} size={18} />
                <div>
                  <h4>{t}</h4>
                  <p className="muted">{d}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="cta-band">
          <div>
            <h2>Not sure what you need?</h2>
            <p className="muted">
              That’s normal. Tell us about your business and we’ll suggest something that fits.
            </p>
          </div>
          <div className="row">
            <Link to="/contact" className="btn btn-primary btn-lg">
              Start a project
            </Link>
            <Link to="/templates" className="btn btn-lg">
              Look at templates
            </Link>
          </div>
        </div>
      </div>
    </Watermark>
  )
}

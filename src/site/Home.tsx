import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { useLoad, useSeen, useTitle } from '../lib/hooks'
import type { Post, Review, Settings, TeamMember, Template } from '../lib/types'
import { TemplatePreview } from '../ui/TemplatePreview'
import { Icon } from '../ui/Icon'
import { Mark } from '../ui/Brand'
import { Stars } from '../ui/bits'
import { TemplateCard } from './TemplateCard'
import { DotField } from './DotField'
import { Perks, type Perk } from './Perks'
import { SectionHead } from './Layout'
import { dateShort } from '../lib/format'

interface HomeData {
  settings: Settings
  templates: Template[]
  posts: Post[]
  testimonials: Review[]
  team: TeamMember[]
  stats: { templates: number; categories: number } | null
}

const PERKS: Perk[] = [
  {
    icon: 'globe',
    title: 'Your own address',
    text: 'A real website with your name on it, not a page inside someone else’s app.',
  },
  {
    icon: 'phoneDevice',
    title: 'Built for phones',
    text: 'Most of your customers will find you on their phone. We design for that first.',
  },
  {
    icon: 'chat',
    title: 'You see everything',
    text: 'Chat, progress, previews and approvals all live in your Sura account.',
  },
  {
    icon: 'plus',
    title: 'Room to grow',
    text: 'Need booking next month or a store next year? Ask, and we add it.',
  },
]

const STEPS = [
  [
    'Tell us about your business',
    'Pick a template you like or just describe what you do. It takes about five minutes.',
  ],
  [
    'We plan it together',
    'We agree on pages, features and a price before any work starts. No surprises.',
  ],
  [
    'Watch it come together',
    'Follow progress, check the preview on your phone and ask for changes from your account.',
  ],
  [
    'Launch, then keep going',
    'Your site goes live. We stay around for fixes, updates and whatever you need next.',
  ],
]

const COMPARE = [
  ['Built for selling products, and only that', 'A site shaped around what you actually do'],
  ['Same layout as thousands of other shops', 'Your own design, colors and pages'],
  ['Monthly fees that grow with your sales', 'Add a store, booking or anything else later'],
  ['Hard to add booking, menus or anything custom', 'Real people you can message any time'],
]

// Steps fade in one by one the first time they scroll into view.
function Steps() {
  const [ref, seen] = useSeen<HTMLOListElement>()
  return (
    <ol ref={ref} className={`steps reveal-steps${seen ? ' on' : ''}`}>
      {STEPS.map(([title, text], i) => (
        <li key={title} className="step" style={{ '--i': i } as CSSProperties}>
          <span className="step-num">{String(i + 1).padStart(2, '0')}</span>
          <h3>{title}</h3>
          <p className="muted">{text}</p>
        </li>
      ))}
    </ol>
  )
}

// First view: both columns fade in, then line by line the store-builder point is struck
// out and the matching Sura point gets its check and turns bold. Timing lives in site.css.
function Compare() {
  const [ref, seen] = useSeen<HTMLDivElement>()
  return (
    <div ref={ref} className={`compare reveal-compare${seen ? ' on' : ''}`}>
      <div className="compare-col">
        <p className="kicker">A typical store builder</p>
        <ul>
          {COMPARE.map(([them], i) => (
            <li key={them} style={{ '--i': i } as CSSProperties}>
              <span className="strike">{them}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="compare-col compare-sura">
        <p className="kicker">With Sura</p>
        <ul>
          {COMPARE.map(([, us], i) => (
            <li key={us} style={{ '--i': i } as CSSProperties}>
              <Icon name="check" size={16} />
              <span>{us}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function HeroStack({ templates }: { templates: Template[] }) {
  const picks = templates.slice(0, 3)
  const [front, setFront] = useState(0)
  if (!picks.length)
    return (
      <div className="hero-stack hero-stack-empty" aria-hidden="true">
        <Mark size={120} />
      </div>
    )
  const order = picks.map((_, i) => (i - front + picks.length) % picks.length)
  return (
    <div className="hero-stack">
      {picks.map((t, i) => (
        <div key={t.id} className={`hero-card pos-${order[i]}`}>
          <span className="hero-card-bar">
            <span />
            <span />
            <span />
            <em>{t.name.toLowerCase()}.com</em>
          </span>
          <TemplatePreview template={t} />
          {order[i] !== 0 && (
            <button
              type="button"
              className="hero-card-hit"
              onClick={() => setFront(i)}
              aria-label={`Show the ${t.name} template`}
            />
          )}
        </div>
      ))}
      <Link to={`/templates/${picks[front]!.slug}`} className="hero-stack-caption">
        <span>
          <strong>{picks[front]!.name}</strong> · {picks[front]!.category}
        </span>
        <Icon name="arrow-up-right" size={16} />
      </Link>
    </div>
  )
}

export function Home() {
  useTitle('Websites for growing businesses')
  const { data } = useLoad<HomeData>('/public/home')
  const templates = data?.templates ?? []

  return (
    <>
      <section className="hero">
        <DotField />
        <div className="wrap hero-inner">
          <div className="hero-copy rise">
            <p className="kicker">A small web team for real businesses</p>
            <h1 className="display">
              Your business,
              <br />
              finally online.
            </h1>
            <p className="hero-lead">
              We build websites for businesses that aren’t online yet, and for the ones stuck on a
              store builder that only does one thing. You follow every step from your own account.
            </p>
            <div className="row hero-actions">
              <Link to="/contact" className="btn btn-primary btn-lg">
                Start a project
                <Icon name="arrow-right" size={17} />
              </Link>
              <Link to="/templates" className="btn btn-lg">
                Browse templates
              </Link>
            </div>
            <dl className="hero-facts">
              <div>
                <dt>{data?.stats?.templates ?? '—'}</dt>
                <dd>templates to start from</dd>
              </div>
              <div>
                <dt>Free</dt>
                <dd>to ask and get a quote</dd>
              </div>
              <div>
                <dt>Yours</dt>
                <dd>domain, content and logins</dd>
              </div>
            </dl>
          </div>
          <div className="rise">
            <HeroStack templates={templates} />
          </div>
        </div>
      </section>

      <section className="wrap section">
        <Perks items={PERKS} />
      </section>

      <section className="wrap section">
        <SectionHead
          index="01"
          kicker="Templates"
          title="Start from something close"
          action={
            <Link to="/templates" className="btn">
              See all templates
              <Icon name="arrow-right" size={16} />
            </Link>
          }
        >
          Each one is a starting point. We change the colors, pages and features to fit your
          business.
        </SectionHead>
        <div className="tgrid">
          {templates.slice(0, 6).map((t) => (
            <TemplateCard key={t.id} t={t} />
          ))}
        </div>
      </section>

      <section className="wrap section">
        <SectionHead index="02" kicker="How it works" title="From first message to launch" />
        <Steps />
      </section>

      <section className="wrap section">
        <Compare />
      </section>

      {data && data.testimonials.length > 0 && (
        <section className="wrap section">
          <SectionHead
            index="03"
            kicker="Testimonials"
            title="From the people we built for"
            action={
              <Link to="/reviews" className="btn">
                All reviews
              </Link>
            }
          />
          <div className="quotes">
            {data.testimonials.slice(0, 3).map((r) => (
              <figure key={r.id} className="quote card">
                <Stars value={r.rating} size={15} />
                <blockquote>“{r.body}”</blockquote>
                <figcaption>
                  <strong>{r.name}</strong>
                  {r.business && <span className="muted"> · {r.business}</span>}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      <section className="wrap section">
        <div className="cta-band">
          <div>
            <h2>Tell us what you do. We’ll take it from there.</h2>
            <p className="muted">Asking costs nothing. You’ll get a reply in your account chat.</p>
          </div>
          <div className="row">
            <Link to="/contact" className="btn btn-primary btn-lg">
              Start a project
            </Link>
            <Link to="/faq" className="btn btn-lg">
              Read the FAQ
            </Link>
          </div>
        </div>
        {data?.posts[0] && (
          <Link to={`/updates/${data.posts[0].slug}`} className="latest-update">
            <span className="pill pill-info">
              {data.posts[0].kind === 'update'
                ? 'Update'
                : data.posts[0].kind === 'news'
                  ? 'News'
                  : 'Announcement'}
            </span>
            <span className="grow">{data.posts[0].title}</span>
            <span className="faint nowrap">
              {data.posts[0].publishedAt ? dateShort(data.posts[0].publishedAt) : ''}
            </span>
            <Icon name="arrow-right" size={16} />
          </Link>
        )}
      </section>
    </>
  )
}

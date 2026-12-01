import { createContext, useContext, useState, type CSSProperties, type ReactNode } from 'react'
import type { Layout, Palette, Template } from '../lib/types'

// A real, rendered mini website for a template. No screenshots: the layout, palette and font
// come from the template record, so editing a template in the admin updates every preview.
// Sizes use container units (see preview.css), so it scales to any card and switches to the
// phone layout when the frame is narrow.

type Look = Pick<Template, 'name' | 'layout' | 'palette' | 'font'>

// Thumbnails sit inside links and cards, so they must not contain real buttons.
const Live = createContext(false)
function Btn({
  className,
  onClick,
  children,
}: {
  className?: string
  onClick?: () => void
  children: ReactNode
}) {
  return useContext(Live) ? (
    <button type="button" className={className} onClick={onClick}>
      {children}
    </button>
  ) : (
    <span className={className}>{children}</span>
  )
}

export function TemplatePreview({
  template,
  mode = 'thumb',
  interactive = false,
}: {
  template: Look
  mode?: 'thumb' | 'full'
  interactive?: boolean
}) {
  const p = template.palette
  const style = {
    '--p-bg': p.bg,
    '--p-surface': p.surface,
    '--p-text': p.text,
    '--p-accent': p.accent,
  } as CSSProperties
  const Body = LAYOUTS[template.layout] ?? Landing
  return (
    <div className={`tp tp-${mode}`} aria-hidden={mode === 'thumb' ? true : undefined}>
      <div
        className={`tp-site tp-font-${template.font} tp-${template.layout}`}
        style={style}
        inert={!interactive || undefined}
      >
        <Live.Provider value={interactive}>
          <Body name={template.name} />
        </Live.Provider>
      </div>
    </div>
  )
}

function Nav({
  name,
  links,
  cta,
  cart,
}: {
  name: string
  links: string[]
  cta?: string
  cart?: number
}) {
  return (
    <div className="tp-nav">
      <span className="tp-logo">
        <span className="tp-logo-mark" />
        {name}
      </span>
      <span className="tp-links">
        {links.map((l) => (
          <span key={l}>{l}</span>
        ))}
      </span>
      {cart !== undefined && <span className="tp-cart">Bag · {cart}</span>}
      {cta && <span className="tp-btn tp-btn-sm">{cta}</span>}
      <span className="tp-burger" />
    </div>
  )
}

const Img = ({
  v = 0,
  label,
  className = '',
}: {
  v?: number
  label?: string
  className?: string
}) => (
  <span className={`tp-img tp-img-${v % 6} ${className}`}>
    {label && <span className="tp-img-label">{label}</span>}
  </span>
)

function Shop({ name }: { name: string }) {
  const cats = ['All', 'New', 'Bags', 'Home']
  const items = [
    ['Canvas tote', '₱650', 'Bags'],
    ['Linen shirt', '₱1,290', 'New'],
    ['Clay mug', '₱420', 'Home'],
    ['Woven basket', '₱880', 'Home'],
    ['Day pack', '₱1,450', 'Bags'],
    ['Cotton tee', '₱590', 'New'],
    ['Table runner', '₱760', 'Home'],
    ['Card holder', '₱380', 'Bags'],
  ]
  const [cat, setCat] = useState('All')
  const [bag, setBag] = useState(2)
  const shown = items.filter((i) => cat === 'All' || i[2] === cat)
  return (
    <>
      <Nav name={name} links={['Shop', 'New', 'About', 'Contact']} cart={bag} />
      <div className="tp-hero tp-hero-band">
        <div>
          <p className="tp-eyebrow">New this week</p>
          <h3 className="tp-h1">Small-batch goods, made to last.</h3>
          <span className="tp-btn">Shop the drop</span>
        </div>
        <Img v={1} className="tp-hero-img" />
      </div>
      <div className="tp-section">
        <div className="tp-chips">
          {cats.map((c) => (
            <Btn key={c} className={`tp-chip ${c === cat ? 'on' : ''}`} onClick={() => setCat(c)}>
              {c}
            </Btn>
          ))}
          <span className="tp-search">Search products</span>
        </div>
        <div className="tp-grid tp-grid-4">
          {shown.map((i, n) => (
            <div key={i[0]} className="tp-product">
              <Img v={n + 2} />
              <div className="tp-row">
                <span className="tp-strong">{i[0]}</span>
                <span>{i[1]}</span>
              </div>
              <Btn className="tp-link" onClick={() => setBag((b) => b + 1)}>
                Add to bag
              </Btn>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

function Menu({ name }: { name: string }) {
  const menu: Record<string, [string, string, string][]> = {
    Coffee: [
      ['House blend', 'Dark, chocolatey, a little smoky', '₱120'],
      ['Spanish latte', 'Sweet milk, double shot', '₱160'],
      ['Cold brew', '18 hours, served over ice', '₱150'],
      ['Matcha latte', 'Ceremonial grade', '₱170'],
    ],
    Bread: [
      ['Pandesal (6)', 'Baked every morning at 5', '₱60'],
      ['Ube cheese loaf', 'Soft, swirled, filled', '₱180'],
      ['Sourdough', 'Two-day ferment', '₱260'],
      ['Ensaymada', 'Butter, sugar, cheese', '₱95'],
    ],
    Meals: [
      ['Longganisa plate', 'Garlic rice, egg, pickles', '₱220'],
      ['Tuyo pasta', 'Olive oil, chili, herbs', '₱240'],
      ['Chicken sandwich', 'Pickled slaw, house bun', '₱210'],
    ],
  }
  const [tab, setTab] = useState('Coffee')
  return (
    <>
      <Nav name={name} links={['Menu', 'About', 'Visit']} cta="Order" />
      <div className="tp-hero tp-hero-center">
        <p className="tp-eyebrow">Open daily · 7am to 8pm</p>
        <h3 className="tp-h1 tp-display">Fresh bread, good coffee, no rush.</h3>
        <div className="tp-row tp-gap">
          <span className="tp-btn">See the menu</span>
          <span className="tp-btn tp-btn-ghost">Get directions</span>
        </div>
      </div>
      <div className="tp-section tp-split">
        <div>
          <div className="tp-tabs">
            {Object.keys(menu).map((t) => (
              <Btn key={t} className={t === tab ? 'on' : ''} onClick={() => setTab(t)}>
                {t}
              </Btn>
            ))}
          </div>
          <div className="tp-menu">
            {menu[tab]!.map(([n, d, pr]) => (
              <div key={n} className="tp-menu-item">
                <div>
                  <span className="tp-strong">{n}</span>
                  <span className="tp-muted">{d}</span>
                </div>
                <span className="tp-dots" />
                <span className="tp-strong">{pr}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="tp-card tp-visit">
          <span className="tp-map" />
          <span className="tp-strong">Visit us</span>
          <span className="tp-muted">Corner of Mabini and Rizal</span>
          <span className="tp-muted">Mon to Sun, 7am to 8pm</span>
        </div>
      </div>
    </>
  )
}

function Booking({ name }: { name: string }) {
  const services = [
    ['Haircut', '45 min', '₱350'],
    ['Color', '2 hrs', '₱1,800'],
    ['Treatment', '1 hr', '₱900'],
    ['Nails', '1 hr', '₱450'],
  ]
  const times = ['10:00', '11:30', '1:00', '2:30', '4:00', '5:30']
  const [svc, setSvc] = useState(0)
  const [slot, setSlot] = useState(2)
  return (
    <>
      <Nav name={name} links={['Services', 'Team', 'Gallery']} cta="Book" />
      <div className="tp-hero tp-split tp-hero-booking">
        <div>
          <p className="tp-eyebrow">Walk-ins welcome</p>
          <h3 className="tp-h1 tp-display">Take an hour for yourself.</h3>
          <p className="tp-muted tp-lead">
            Pick a service and a time. We confirm by text within the hour.
          </p>
          <div className="tp-avatars">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={`tp-avatar tp-img-${i}`} />
            ))}
            <span className="tp-muted">Four stylists on today</span>
          </div>
        </div>
        <div className="tp-card tp-book">
          <span className="tp-strong">Book a visit</span>
          {services.map(([n, d, pr], i) => (
            <Btn key={n} className={`tp-option ${i === svc ? 'on' : ''}`} onClick={() => setSvc(i)}>
              <span>{n}</span>
              <span className="tp-muted">{d}</span>
              <span className="tp-strong">{pr}</span>
            </Btn>
          ))}
          <div className="tp-slots">
            {times.map((t, i) => (
              <Btn key={t} className={i === slot ? 'on' : ''} onClick={() => setSlot(i)}>
                {t}
              </Btn>
            ))}
          </div>
          <span className="tp-btn tp-btn-block">Request {times[slot]}</span>
        </div>
      </div>
      <div className="tp-section">
        <div className="tp-grid tp-grid-3">
          {[0, 1, 2].map((i) => (
            <Img key={i} v={i + 3} className="tp-tall" />
          ))}
        </div>
      </div>
    </>
  )
}

function Service({ name }: { name: string }) {
  const list = [
    'Aircon cleaning',
    'Leak repair',
    'Electrical',
    'Appliance fix',
    'Deep cleaning',
    'Installations',
  ]
  const faqs = [
    'How fast can you come?',
    'Do you charge for checking?',
    'Which areas do you cover?',
  ]
  const [open, setOpen] = useState(0)
  return (
    <>
      <Nav name={name} links={['Services', 'Our work', 'Areas']} cta="Call now" />
      <div className="tp-hero tp-split tp-hero-service">
        <div>
          <p className="tp-eyebrow">Same-day visits in the city</p>
          <h3 className="tp-h1">Fast, honest repairs. Price before we start.</h3>
          <div className="tp-row tp-gap">
            <span className="tp-btn">Get a quote</span>
            <span className="tp-muted">or call 0900 000 0000</span>
          </div>
        </div>
        <div className="tp-card tp-form">
          <span className="tp-strong">Request a quote</span>
          <span className="tp-input">Your name</span>
          <span className="tp-input">What needs fixing?</span>
          <span className="tp-input tp-input-tall">Tell us a bit more</span>
          <span className="tp-btn tp-btn-block">Send request</span>
        </div>
      </div>
      <div className="tp-section">
        <div className="tp-grid tp-grid-3">
          {list.map((l, i) => (
            <div key={l} className="tp-card tp-service">
              <span className={`tp-icon tp-img-${i}`} />
              <span className="tp-strong">{l}</span>
              <span className="tp-muted">From a quick check to a full job.</span>
            </div>
          ))}
        </div>
        <div className="tp-faq">
          {faqs.map((f, i) => (
            <Btn
              key={f}
              className={`tp-faq-item ${open === i ? 'on' : ''}`}
              onClick={() => setOpen(i)}
            >
              <span className="tp-strong">{f}</span>
              {open === i && (
                <span className="tp-muted">
                  Usually within the day. We'll tell you the price before any work starts.
                </span>
              )}
            </Btn>
          ))}
        </div>
      </div>
    </>
  )
}

function Portfolio({ name }: { name: string }) {
  const work = [
    'Harbor wedding',
    'Studio portraits',
    'Coffee brand',
    'Night market',
    'Album cover',
    'Travel series',
  ]
  return (
    <>
      <Nav name={name} links={['Work', 'About', 'Contact']} />
      <div className="tp-hero tp-hero-portfolio">
        <h3 className="tp-h1 tp-huge">{name}</h3>
        <p className="tp-muted tp-lead">Photography and design for people and small brands.</p>
      </div>
      <div className="tp-section">
        <div className="tp-masonry">
          {work.map((w, i) => (
            <div key={w} className={`tp-work tp-work-${i % 3}`}>
              <Img v={i} />
              <span className="tp-muted">{w}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

function Landing({ name }: { name: string }) {
  return (
    <>
      <Nav name={name} links={['About', 'Services', 'Contact']} cta="Message us" />
      <div className="tp-hero tp-hero-center tp-hero-landing">
        <p className="tp-eyebrow">Since 2019</p>
        <h3 className="tp-h1 tp-display">Everything you need to know about us, on one page.</h3>
        <div className="tp-row tp-gap">
          <span className="tp-btn">Message us</span>
          <span className="tp-btn tp-btn-ghost">See services</span>
        </div>
      </div>
      <div className="tp-section">
        <div className="tp-grid tp-grid-3">
          {['What we do', 'How it works', 'Where to find us'].map((t, i) => (
            <div key={t} className="tp-feature">
              <span className={`tp-icon tp-img-${i + 1}`} />
              <span className="tp-strong">{t}</span>
              <span className="tp-muted">
                A short, plain answer that a customer can read in five seconds.
              </span>
            </div>
          ))}
        </div>
        <div className="tp-quote">
          <span className="tp-display">
            “Finally a link we can send people instead of a screenshot.”
          </span>
          <span className="tp-muted">A happy customer</span>
        </div>
      </div>
    </>
  )
}

const LAYOUTS: Record<Layout, (p: { name: string }) => React.ReactNode> = {
  shop: Shop,
  menu: Menu,
  booking: Booking,
  service: Service,
  portfolio: Portfolio,
  landing: Landing,
}

export const LAYOUT_OPTIONS: { value: Layout; label: string; hint: string }[] = [
  { value: 'shop', label: 'Online store', hint: 'Catalog, filters, product cards' },
  { value: 'menu', label: 'Menu', hint: 'Cafés and restaurants' },
  { value: 'booking', label: 'Booking', hint: 'Services, times, requests' },
  { value: 'service', label: 'Service business', hint: 'Quote form, services, FAQ' },
  { value: 'portfolio', label: 'Portfolio', hint: 'Big images, case pages' },
  { value: 'landing', label: 'One page', hint: 'Simple single-page site' },
]

export const PALETTE_PRESETS: { name: string; palette: Palette }[] = [
  {
    name: 'Paper',
    palette: { bg: '#f5f5f2', surface: '#ffffff', text: '#121314', accent: '#121314' },
  },
  {
    name: 'Charcoal',
    palette: { bg: '#111111', surface: '#1a1a1a', text: '#f2f2ee', accent: '#d8d2c4' },
  },
  {
    name: 'Terracotta',
    palette: { bg: '#f4ede4', surface: '#fffaf3', text: '#2b1f17', accent: '#a5532c' },
  },
  {
    name: 'Forest',
    palette: { bg: '#eef1ec', surface: '#fbfcf9', text: '#1d2a22', accent: '#5d7d5a' },
  },
  {
    name: 'Harbor',
    palette: { bg: '#eef0f2', surface: '#ffffff', text: '#14191f', accent: '#2f5d8a' },
  },
  {
    name: 'Rose',
    palette: { bg: '#efe9e6', surface: '#faf6f4', text: '#2a2224', accent: '#8c5a6a' },
  },
  {
    name: 'Citrus',
    palette: { bg: '#f6f4ec', surface: '#ffffff', text: '#1c1c14', accent: '#d9822b' },
  },
  {
    name: 'Lilac',
    palette: { bg: '#f1f0f7', surface: '#ffffff', text: '#1c1a2e', accent: '#5b54a8' },
  },
]

import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useTitle } from '../lib/hooks'
import { Mark } from '../ui/Brand'

/**
 * Tiny, safe formatter for posts and long text: blank line = new paragraph, "- " = list,
 * "## " = heading, **bold**, and bare https links. No HTML is ever injected.
 */
export function RichText({ text }: { text: string }) {
  const blocks = text.replace(/\r\n/g, '\n').split(/\n{2,}/)
  return (
    <div className="prose">
      {blocks.map((block, i) => {
        const lines = block.split('\n')
        if (lines.every((l) => /^\s*[-*] /.test(l)))
          return (
            <ul key={i}>
              {lines.map((l, j) => (
                <li key={j}>{inline(l.replace(/^\s*[-*] /, ''))}</li>
              ))}
            </ul>
          )
        if (block.startsWith('## ')) return <h3 key={i}>{inline(block.slice(3))}</h3>
        return (
          <p key={i}>
            {lines.map((l, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                {inline(l)}
              </Fragment>
            ))}
          </p>
        )
      })}
    </div>
  )
}

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /(\*\*[^*]+\*\*|https?:\/\/[^\s)]+)/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const tok = m[0]
    out.push(
      tok.startsWith('**') ? (
        <strong key={m.index}>{tok.slice(2, -2)}</strong>
      ) : (
        <a key={m.index} href={tok} target="_blank" rel="noreferrer">
          {tok.replace(/^https?:\/\//, '')}
        </a>
      ),
    )
    last = m.index + tok.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

export function Privacy() {
  useTitle('Privacy')
  return (
    <div className="wrap page narrow">
      <header className="page-hero">
        <p className="kicker">Privacy</p>
        <h1 className="display-sm">What we keep, and why</h1>
      </header>
      <div className="prose">
        <p>We only keep what we need to build and run your website with you.</p>
        <h3>Your account</h3>
        <ul>
          <li>Your name, email, and optionally your phone and business name.</li>
          <li>Your password is stored as a one-way hash. Nobody at Sura can read it.</li>
          <li>Sign-ins use a secure cookie. You can see and end your sessions in Settings.</li>
        </ul>
        <h3>Your projects</h3>
        <ul>
          <li>Inquiries, project details, chat messages, approvals and quotes.</li>
          <li>
            Logins you put in a project vault are encrypted. Every time someone opens one, it’s
            logged.
          </li>
          <li>Team notes about your project are for the team only.</li>
        </ul>
        <h3>On this device</h3>
        <ul>
          <li>
            Your theme choice, and drafts of what you’re typing so you don’t lose them. Drafts are
            cleared when you sign out.
          </li>
        </ul>
        <h3>What we don’t do</h3>
        <ul>
          <li>We don’t sell or share your information. No ads and no tracking scripts.</li>
        </ul>
        <p>
          Want your account or data removed? <Link to="/contact">Message us</Link> and we’ll take
          care of it.
        </p>
      </div>
    </div>
  )
}

export function NotFound() {
  useTitle('Page not found')
  return (
    <div className="wrap page narrow center notfound">
      <Mark size={64} />
      <h1 className="display-sm">This page isn’t here</h1>
      <p className="muted">The link might be old, or the page moved.</p>
      <div className="row" style={{ justifyContent: 'center' }}>
        <Link to="/" className="btn btn-primary">
          Go home
        </Link>
        <Link to="/templates" className="btn">
          Browse templates
        </Link>
      </div>
    </div>
  )
}

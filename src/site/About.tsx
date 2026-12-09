import { Link } from 'react-router'
import { useLoad, useTitle } from '../lib/hooks'
import type { TeamMember } from '../lib/types'
import { Avatar, Loaded } from '../ui/bits'
import { Mark } from '../ui/Brand'
import { SectionHead } from './Layout'
import { Watermark } from './Watermark'

const HOW = [
  ['We talk like people', 'No jargon. If something is technical, we explain it in plain words.'],
  ['Small on purpose', 'You deal with the people building your site, every time.'],
  ['Price first', 'You see a written quote before we start. Nothing gets added without asking.'],
  ['Built to change', 'Your business will grow. The website should be able to grow with it.'],
]

export function About() {
  useTitle('About')
  const state = useLoad<{ team: TeamMember[]; story: string }>('/public/team')
  return (
    <Watermark>
      <div className="wrap page">
        <header className="page-hero about-hero">
          <div>
            <p className="kicker">About Sura</p>
            <h1 className="display-sm">A small team helping businesses get online properly.</h1>
          </div>
          <Mark size={88} className="about-mark" />
        </header>

        <Loaded state={state}>
          {({ team, story }) => (
            <>
              {story && (
                <section className="about-story">
                  {story.split(/\n{2,}/).map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </section>
              )}
              {team.length > 0 && (
                <section className="section">
                  <SectionHead index="01" kicker="The team" title="Who you’ll be working with" />
                  <div className="team-grid">
                    {team.map((m) => (
                      <article key={m.id} className="member card card-pad">
                        <Avatar name={m.name} tone={m.tone} size={56} />
                        <div>
                          <h3>{m.name}</h3>
                          {m.title && <p className="faint">{m.title}</p>}
                        </div>
                        {m.bio && <p className="muted">{m.bio}</p>}
                      </article>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </Loaded>

        <section className="section">
          <SectionHead
            index={state.data?.team.length ? '02' : '01'}
            kicker="How we work"
            title="What you can expect from us"
          />
          <div className="included">
            {HOW.map(([t, d]) => (
              <div key={t}>
                <h3>{t}</h3>
                <p className="muted">{d}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="cta-band">
          <div>
            <h2>Want to work with us?</h2>
            <p className="muted">Send an inquiry or just ask a question. Both are free.</p>
          </div>
          <Link to="/contact" className="btn btn-primary btn-lg">
            Get in touch
          </Link>
        </div>
      </div>
    </Watermark>
  )
}

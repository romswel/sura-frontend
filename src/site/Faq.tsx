import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useLoad, useTitle } from '../lib/hooks'
import type { Faq } from '../lib/types'
import { Empty, Loaded } from '../ui/bits'
import { Icon } from '../ui/Icon'

export function FaqPage() {
  useTitle('FAQ')
  const state = useLoad<{ faqs: Faq[] }>('/public/faqs')
  const [q, setQ] = useState('')
  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const list = (state.data?.faqs ?? []).filter(
      (f) => !needle || `${f.question} ${f.answer}`.toLowerCase().includes(needle),
    )
    const map = new Map<string, Faq[]>()
    for (const f of list) map.set(f.category, [...(map.get(f.category) ?? []), f])
    return [...map.entries()]
  }, [state.data, q])

  return (
    <div className="wrap page narrow">
      <header className="page-hero">
        <p className="kicker">FAQ</p>
        <h1 className="display-sm">Questions people usually ask</h1>
      </header>
      <div className="search faq-search">
        <Icon name="search" size={17} />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search questions"
          aria-label="Search questions"
        />
      </div>
      <Loaded state={state}>
        {() =>
          groups.length ? (
            <div className="stack-lg">
              {groups.map(([cat, faqs]) => (
                <section key={cat}>
                  <h2 className="mini-title">{cat}</h2>
                  <div className="faq-list">
                    {faqs.map((f) => (
                      <details key={f.id} className="faq" open={Boolean(q)}>
                        <summary>
                          <span>{f.question}</span>
                          <Icon name="plus" size={18} />
                        </summary>
                        <p className="muted pre">{f.answer}</p>
                      </details>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <Empty icon="help" title="No question matches that">
              Ask us directly instead.
            </Empty>
          )
        }
      </Loaded>
      <div className="cta-band">
        <div>
          <h2>Still wondering about something?</h2>
          <p className="muted">Ask us. No account needed for a quick question.</p>
        </div>
        <Link to="/contact#question" className="btn btn-primary btn-lg">
          Ask a question
        </Link>
      </div>
    </div>
  )
}

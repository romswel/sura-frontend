import { Link } from 'react-router'
import { useLoad, useTitle } from '../lib/hooks'
import type { Review } from '../lib/types'
import { Empty, Loaded, Stars } from '../ui/bits'
import { dateShort } from '../lib/format'
import { Watermark } from './Watermark'

export function Reviews() {
  useTitle('Reviews')
  const state = useLoad<{ reviews: Review[]; average: number | null; count: number }>(
    '/public/reviews',
  )
  return (
    <Watermark>
      <div className="wrap page narrow">
        <header className="page-hero">
          <p className="kicker">Reviews and testimonials</p>
          <h1 className="display-sm">What clients say about working with us</h1>
          <p className="section-lead">
            Only clients with a real project can leave a review, from inside their account. We don’t
            edit them.
          </p>
        </header>
        <Loaded state={state}>
          {({ reviews, average, count }) =>
            count === 0 ? (
              <div className="card">
                <Empty
                  icon="star"
                  title="No reviews yet"
                  action={
                    <Link to="/contact" className="btn btn-primary">
                      Be one of the first
                    </Link>
                  }
                >
                  We’re a new team, so this page is still empty. Every review here will come from a
                  client after their project.
                </Empty>
              </div>
            ) : (
              <>
                <div className="review-summary card card-pad">
                  <span className="review-score">{average?.toFixed(1)}</span>
                  <div>
                    <Stars value={Math.round(average ?? 0)} />
                    <p className="muted">
                      From {count} client review{count === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>
                <div className="review-list">
                  {reviews.map((r) => (
                    <article
                      key={r.id}
                      className={`review card card-pad ${r.featured ? 'review-featured' : ''}`}
                    >
                      <div className="row-between">
                        <Stars value={r.rating} size={15} />
                        <span className="faint">{dateShort(r.createdAt)}</span>
                      </div>
                      <p className="review-body pre">{r.body}</p>
                      <p>
                        <strong>{r.name}</strong>
                        {r.business && <span className="muted"> · {r.business}</span>}
                      </p>
                      {r.reply && (
                        <div className="review-reply">
                          <p className="kicker">Reply from Sura</p>
                          <p className="pre">{r.reply}</p>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </>
            )
          }
        </Loaded>
      </div>
    </Watermark>
  )
}

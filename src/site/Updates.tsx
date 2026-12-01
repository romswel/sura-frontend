import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useLoad, useTitle } from '../lib/hooks'
import type { Post } from '../lib/types'
import { Back, Empty, Loaded, Segmented } from '../ui/bits'
import { Icon } from '../ui/Icon'
import { dateLong } from '../lib/format'
import { RichText } from './Misc'

const KIND_LABEL = { update: 'Update', announcement: 'Announcement', news: 'News' } as const
type Kind = 'all' | Post['kind']

export function Updates() {
  useTitle('Updates')
  const [kind, setKind] = useState<Kind>('all')
  const state = useLoad<{ posts: Post[] }>(`/public/posts${kind === 'all' ? '' : `?kind=${kind}`}`)
  return (
    <div className="wrap page narrow">
      <header className="page-hero">
        <p className="kicker">Updates</p>
        <h1 className="display-sm">What’s new at Sura</h1>
        <p className="section-lead">
          New features on this website, announcements and news from the team.
        </p>
      </header>
      <Segmented
        label="Show"
        value={kind}
        onChange={setKind}
        options={[
          { value: 'all', label: 'Everything' },
          { value: 'update', label: 'Updates' },
          { value: 'announcement', label: 'Announcements' },
          { value: 'news', label: 'News' },
        ]}
      />
      <div className="post-list">
        <Loaded state={state}>
          {({ posts }) =>
            posts.length ? (
              posts.map((p) => (
                <Link key={p.id} to={`/updates/${p.slug}`} className="post-row card">
                  <div className="post-row-meta">
                    <span
                      className={`pill ${p.kind === 'announcement' ? 'pill-warn' : p.kind === 'news' ? 'pill-info' : 'pill-ok'}`}
                    >
                      {KIND_LABEL[p.kind]}
                    </span>
                    {p.version && <span className="mono faint">v{p.version}</span>}
                    {p.pinned && (
                      <span className="faint row" style={{ gap: 4 }}>
                        <Icon name="pin" size={13} /> Pinned
                      </span>
                    )}
                  </div>
                  <h2>{p.title}</h2>
                  {p.summary && <p className="muted">{p.summary}</p>}
                  <span className="faint">{p.publishedAt ? dateLong(p.publishedAt) : ''}</span>
                </Link>
              ))
            ) : (
              <Empty icon="megaphone" title="Nothing here yet" />
            )
          }
        </Loaded>
      </div>
    </div>
  )
}

export function UpdatePost() {
  const { slug } = useParams()
  const state = useLoad<{ post: Post }>(`/public/posts/${slug}`)
  useTitle(state.data?.post.title ?? 'Update')
  return (
    <div className="wrap page narrow">
      <Back to="/updates" label="All updates" />
      <Loaded state={state}>
        {({ post }) => (
          <article className="post">
            <div className="post-row-meta">
              <span className="pill pill-muted">{KIND_LABEL[post.kind]}</span>
              {post.version && <span className="mono faint">v{post.version}</span>}
            </div>
            <h1 className="display-sm">{post.title}</h1>
            <p className="faint">
              {post.publishedAt ? dateLong(post.publishedAt) : ''}
              {post.author ? ` · ${post.author}` : ''}
            </p>
            {post.summary && <p className="section-lead">{post.summary}</p>}
            <RichText text={post.body ?? ''} />
          </article>
        )}
      </Loaded>
    </div>
  )
}

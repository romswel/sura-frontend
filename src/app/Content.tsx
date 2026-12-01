import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { ApiError, del, patch, post, put, errorText } from '../lib/api'
import { useLoad, useTitle } from '../lib/hooks'
import { dateShort } from '../lib/format'
import type { Faq, Post, Review, Settings } from '../lib/types'
import {
  Chips,
  Empty,
  Input,
  Loaded,
  PageHead,
  Select,
  Stars,
  Status,
  Tabs,
  TextArea,
} from '../ui/bits'
import { Dialog } from '../ui/Dialog'
import { Icon } from '../ui/Icon'
import { useFeedback } from '../ui/feedback'
import { RichText } from '../site/Misc'
import { useSite } from '../site/Layout'

type Tab = 'posts' | 'faq' | 'reviews' | 'settings'

export function Content() {
  useTitle('Website content')
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) ?? 'posts'
  return (
    <div className="app-page">
      <PageHead title="Website content">
        Everything on the public site that isn’t a template.
      </PageHead>
      <Tabs
        label="Content"
        value={tab}
        onChange={(t) => setParams(t === 'posts' ? {} : { tab: t }, { replace: true })}
        tabs={[
          { id: 'posts', label: 'Updates page', icon: 'megaphone' },
          { id: 'faq', label: 'FAQ', icon: 'help' },
          { id: 'reviews', label: 'Reviews', icon: 'star' },
          { id: 'settings', label: 'Contact & settings', icon: 'settings' },
        ]}
      />
      {tab === 'posts' && <Posts />}
      {tab === 'faq' && <Faqs />}
      {tab === 'reviews' && <Reviews />}
      {tab === 'settings' && <SiteSettings />}
    </div>
  )
}

const KIND_LABEL = { update: 'Update', announcement: 'Announcement', news: 'News' }

function Posts() {
  const state = useLoad<{ posts: Post[] }>('/admin/posts')
  const { toast, confirm } = useFeedback()
  const [editing, setEditing] = useState<Post | 'new' | null>(null)
  const [f, setF] = useState({
    kind: 'update' as Post['kind'],
    title: '',
    summary: '',
    body: '',
    version: '',
    pinned: false,
  })
  const [preview, setPreview] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const open = (p: Post | 'new') => {
    setEditing(p)
    setPreview(false)
    setError(null)
    setF(
      p === 'new'
        ? { kind: 'update', title: '', summary: '', body: '', version: '', pinned: false }
        : {
            kind: p.kind,
            title: p.title,
            summary: p.summary,
            body: p.body ?? '',
            version: p.version ?? '',
            pinned: p.pinned,
          },
    )
  }
  const save = async (status: Post['status']) => {
    try {
      const body = { ...f, version: f.version || null, status }
      if (editing === 'new') await post('/admin/posts', body)
      else if (editing) await put(`/admin/posts/${editing.id}`, body)
      setEditing(null)
      state.reload()
      toast(status === 'published' ? 'Published on the Updates page' : 'Draft saved')
    } catch (err) {
      setError(errorText(err))
    }
  }
  return (
    <div className="stack">
      <div className="row-between">
        <p className="muted">
          Write a post every time something changes on the site, or when you have news. Keep it
          short and plain.
        </p>
        <button type="button" className="btn btn-primary" onClick={() => open('new')}>
          <Icon name="plus" size={15} />
          New post
        </button>
      </div>
      <Loaded state={state}>
        {({ posts }) =>
          posts.length ? (
            <div className="card list">
              {posts.map((p) => (
                <button key={p.id} type="button" className="list-item" onClick={() => open(p)}>
                  <div className="grow">
                    <div className="list-title">
                      {p.pinned && <Icon name="pin" size={13} />} {p.title}
                    </div>
                    <div className="list-sub">
                      {KIND_LABEL[p.kind]}
                      {p.version ? ` · v${p.version}` : ''} ·{' '}
                      {p.publishedAt ? dateShort(p.publishedAt) : 'not published'}
                    </div>
                  </div>
                  <Status value={p.status} />
                </button>
              ))}
            </div>
          ) : (
            <div className="card">
              <Empty icon="megaphone" title="No posts yet" />
            </div>
          )
        }
      </Loaded>
      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'New post' : 'Edit post'}
        wide
        footer={
          <>
            {editing && editing !== 'new' && (
              <button
                type="button"
                className="btn btn-danger"
                style={{ marginRight: 'auto' }}
                onClick={async () => {
                  if (
                    !(await confirm({
                      title: 'Delete this post?',
                      confirm: 'Delete',
                      danger: true,
                    }))
                  )
                    return
                  await del(`/admin/posts/${editing.id}`)
                  setEditing(null)
                  state.reload()
                }}
              >
                Delete
              </button>
            )}
            <button type="button" className="btn" onClick={() => setPreview((p) => !p)}>
              {preview ? 'Edit' : 'Preview'}
            </button>
            <button type="button" className="btn" onClick={() => save('draft')}>
              Save draft
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!f.title.trim()}
              onClick={() => save('published')}
            >
              Publish
            </button>
          </>
        }
      >
        {preview ? (
          <div className="stack">
            <h2>{f.title}</h2>
            {f.summary && <p className="section-lead">{f.summary}</p>}
            <RichText text={f.body} />
          </div>
        ) : (
          <div className="form-grid">
            {error && <p className="form-error span-2">{error}</p>}
            <Select
              label="Kind"
              value={f.kind}
              onChange={(e) => setF({ ...f, kind: e.target.value as Post['kind'] })}
              options={[
                { value: 'update', label: 'Update (what changed)' },
                { value: 'announcement', label: 'Announcement' },
                { value: 'news', label: 'News' },
              ]}
            />
            <Input
              label="Version"
              optional
              value={f.version}
              onChange={(e) => setF({ ...f, version: e.target.value })}
              placeholder="1.1"
            />
            <Input
              label="Title"
              value={f.title}
              onChange={(e) => setF({ ...f, title: e.target.value })}
              className="span-2"
            />
            <Input
              label="One-line summary"
              optional
              value={f.summary}
              onChange={(e) => setF({ ...f, summary: e.target.value })}
              className="span-2"
            />
            <TextArea
              label="Post"
              rows={10}
              value={f.body}
              onChange={(e) => setF({ ...f, body: e.target.value })}
              className="span-2"
              hint="Blank line = new paragraph. Start lines with “- ” for a list, “## ” for a heading. **bold** works."
            />
            <label className="check span-2">
              <input
                type="checkbox"
                checked={f.pinned}
                onChange={(e) => setF({ ...f, pinned: e.target.checked })}
              />
              Pin to the top of the Updates page
            </label>
          </div>
        )}
      </Dialog>
    </div>
  )
}

function Faqs() {
  const state = useLoad<{ faqs: Faq[] }>('/admin/faqs')
  const { toast, confirm } = useFeedback()
  const [editing, setEditing] = useState<Faq | 'new' | null>(null)
  const [f, setF] = useState({
    question: '',
    answer: '',
    category: 'General',
    sort: 100,
    published: true,
  })
  const open = (x: Faq | 'new') => {
    setEditing(x)
    setF(
      x === 'new'
        ? {
            question: '',
            answer: '',
            category: 'General',
            sort: (state.data?.faqs.length ?? 0) + 1,
            published: true,
          }
        : {
            question: x.question,
            answer: x.answer,
            category: x.category,
            sort: x.sort,
            published: x.published,
          },
    )
  }
  const save = async () => {
    try {
      if (editing === 'new') await post('/admin/faqs', f)
      else if (editing) await put(`/admin/faqs/${editing.id}`, f)
      setEditing(null)
      state.reload()
      toast('Saved')
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }
  return (
    <div className="stack">
      <div className="row-between">
        <p className="muted">Answer the questions people keep asking you in chat.</p>
        <button type="button" className="btn btn-primary" onClick={() => open('new')}>
          <Icon name="plus" size={15} />
          New question
        </button>
      </div>
      <Loaded state={state}>
        {({ faqs }) => (
          <div className="card list">
            {faqs.map((x) => (
              <button key={x.id} type="button" className="list-item" onClick={() => open(x)}>
                <span className="mono faint">{x.sort}</span>
                <div className="grow">
                  <div className="list-title">{x.question}</div>
                  <div className="list-sub">{x.category}</div>
                </div>
                {!x.published && <Status value="hidden" />}
              </button>
            ))}
          </div>
        )}
      </Loaded>
      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'New question' : 'Edit question'}
        footer={
          <>
            {editing && editing !== 'new' && (
              <button
                type="button"
                className="btn btn-danger"
                style={{ marginRight: 'auto' }}
                onClick={async () => {
                  if (
                    !(await confirm({
                      title: 'Delete this question?',
                      confirm: 'Delete',
                      danger: true,
                    }))
                  )
                    return
                  await del(`/admin/faqs/${editing.id}`)
                  setEditing(null)
                  state.reload()
                }}
              >
                Delete
              </button>
            )}
            <button type="button" className="btn btn-primary" onClick={save}>
              Save
            </button>
          </>
        }
      >
        <div className="stack">
          <Input
            label="Question"
            value={f.question}
            onChange={(e) => setF({ ...f, question: e.target.value })}
          />
          <TextArea
            label="Answer"
            rows={5}
            value={f.answer}
            onChange={(e) => setF({ ...f, answer: e.target.value })}
          />
          <div className="form-grid">
            <Input
              label="Group"
              value={f.category}
              onChange={(e) => setF({ ...f, category: e.target.value })}
            />
            <Input
              label="Order"
              type="number"
              value={String(f.sort)}
              onChange={(e) => setF({ ...f, sort: Number(e.target.value) || 0 })}
            />
          </div>
          <label className="check">
            <input
              type="checkbox"
              checked={f.published}
              onChange={(e) => setF({ ...f, published: e.target.checked })}
            />
            Show on the website
          </label>
        </div>
      </Dialog>
    </div>
  )
}

function Reviews() {
  const state = useLoad<{ reviews: Review[] }>('/admin/reviews')
  const { toast, confirm } = useFeedback()
  const [reply, setReply] = useState<Review | null>(null)
  const [text, setText] = useState('')
  const update = async (r: Review, body: Record<string, unknown>, msg: string) => {
    try {
      await patch(`/admin/reviews/${r.id}`, body)
      state.reload()
      toast(msg)
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }
  return (
    <div className="stack">
      <p className="muted">
        Reviews come from clients in their project page. Approve them to show them on the website.
        Feature the best ones as testimonials on the home page.
      </p>
      <Loaded state={state}>
        {({ reviews }) =>
          reviews.length ? (
            reviews.map((r) => (
              <article key={r.id} className="card card-pad stack-sm">
                <div className="row-between">
                  <div className="row">
                    <Stars value={r.rating} size={15} />
                    <strong>{r.name}</strong>
                    {r.business && <span className="faint">{r.business}</span>}
                  </div>
                  <div className="row">
                    {r.featured && <span className="pill pill-info">Testimonial</span>}
                    <Status value={r.status} />
                  </div>
                </div>
                <p className="pre">{r.body}</p>
                {r.reply && <p className="faint pre">Your reply: {r.reply}</p>}
                <div className="row">
                  {r.status !== 'approved' && (
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() =>
                        update(r, { status: 'approved' }, 'Approved. It’s on the website now.')
                      }
                    >
                      Approve
                    </button>
                  )}
                  {r.status !== 'hidden' && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() =>
                        update(r, { status: 'hidden', featured: false }, 'Hidden from the website')
                      }
                    >
                      Hide
                    </button>
                  )}
                  {r.status === 'approved' && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() =>
                        update(
                          r,
                          { featured: !r.featured },
                          r.featured ? 'No longer a testimonial' : 'Now shown as a testimonial',
                        )
                      }
                    >
                      {r.featured ? 'Unfeature' : 'Make testimonial'}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => {
                      setReply(r)
                      setText(r.reply ?? '')
                    }}
                  >
                    Reply
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={async () => {
                      if (
                        !(await confirm({
                          title: 'Delete this review?',
                          body: 'The client can write a new one later.',
                          confirm: 'Delete',
                          danger: true,
                        }))
                      )
                        return
                      await del(`/admin/reviews/${r.id}`)
                      state.reload()
                    }}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="card">
              <Empty icon="star" title="No reviews yet">
                Clients can leave one once their project is launched.
              </Empty>
            </div>
          )
        }
      </Loaded>
      <Dialog
        open={Boolean(reply)}
        onClose={() => setReply(null)}
        title={`Reply to ${reply?.name}`}
        footer={
          <button
            type="button"
            className="btn btn-primary"
            onClick={async () => {
              if (reply) await update(reply, { reply: text || null }, 'Reply saved')
              setReply(null)
            }}
          >
            Save reply
          </button>
        }
      >
        <TextArea
          label="Public reply"
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          hint="Shows under the review on the website."
        />
      </Dialog>
    </div>
  )
}

function SiteSettings() {
  const state = useLoad<Settings>('/admin/settings')
  const site = useSite()
  const { toast } = useFeedback()
  const [contact, setContact] = useState<Settings['contact'] | null>(null)
  const [s, setS] = useState<Settings['site'] | null>(null)
  const [inq, setInq] = useState<Settings['inquiry'] | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  useEffect(() => {
    if (state.data) {
      setContact(state.data.contact)
      setS(state.data.site)
      setInq(state.data.inquiry)
    }
  }, [state.data])
  const save = async (key: 'contact' | 'site' | 'inquiry', body: unknown) => {
    setErrors({})
    try {
      await put(`/admin/settings/${key}`, body)
      site.reload()
      toast('Saved. The website shows it right away.')
    } catch (err) {
      if (err instanceof ApiError && err.field) setErrors({ [err.field]: err.message })
      else toast(errorText(err), 'bad')
    }
  }
  if (!contact || !s || !inq) return <Loaded state={state}>{() => null}</Loaded>
  const c = (k: keyof Settings['contact']) => ({
    value: contact[k] ?? '',
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setContact({ ...contact, [k]: e.target.value }),
    error: errors[k],
  })
  return (
    <div className="two-col">
      <section className="card card-pad stack">
        <h2 className="card-title">Contact details</h2>
        <p className="muted">Shown in the footer and on the Contact page. Empty ones are hidden.</p>
        <div className="form-grid">
          <Input label="Email" optional type="email" {...c('email')} />
          <Input label="Phone" optional {...c('phone')} />
          <Input
            label="Facebook page"
            optional
            {...c('facebook')}
            placeholder="https://facebook.com/…"
          />
          <Input label="Instagram" optional {...c('instagram')} />
          <Input label="TikTok" optional {...c('tiktok')} />
          <Input label="Hours" optional {...c('hours')} placeholder="Mon to Sat, 9am to 6pm" />
          <Input label="Address" optional {...c('address')} className="span-2" />
        </div>
        <div className="form-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => save('contact', contact)}
          >
            Save contact details
          </button>
        </div>
      </section>
      <div className="stack">
        <section className="card card-pad stack">
          <h2 className="card-title">Site</h2>
          <Input
            label="Announcement bar"
            optional
            value={s.announcement ?? ''}
            onChange={(e) => setS({ ...s, announcement: e.target.value })}
            hint="A short line at the very top of every public page. Leave empty to hide it."
          />
          <label className="check">
            <input
              type="checkbox"
              checked={s.inquiriesOpen !== false}
              onChange={(e) => setS({ ...s, inquiriesOpen: e.target.checked })}
            />
            Taking new projects (turn off when you’re fully booked)
          </label>
          <Input
            label="Currency"
            value={s.currency ?? 'PHP'}
            onChange={(e) => setS({ ...s, currency: e.target.value.toUpperCase().slice(0, 3) })}
            hint="Three letters, like PHP or USD. Used for quotes."
          />
          <TextArea
            label="Our story (About page)"
            rows={6}
            value={s.aboutStory ?? ''}
            onChange={(e) => setS({ ...s, aboutStory: e.target.value })}
            hint="Blank line = new paragraph."
          />
          <div className="form-actions">
            <button type="button" className="btn btn-primary" onClick={() => save('site', s)}>
              Save
            </button>
          </div>
        </section>
        <section className="card card-pad stack">
          <h2 className="card-title">Inquiry form choices</h2>
          <div className="field">
            <span className="label">Budget choices</span>
            <Chips
              options={[]}
              value={inq.budgets}
              onChange={(v) => setInq({ ...inq, budgets: v })}
              allowCustom
              placeholder="Add a range"
            />
          </div>
          <div className="field">
            <span className="label">Timeline choices</span>
            <Chips
              options={[]}
              value={inq.timelines}
              onChange={(v) => setInq({ ...inq, timelines: v })}
              allowCustom
              placeholder="Add a choice"
            />
          </div>
          <p className="faint">Tap a choice to remove it.</p>
          <div className="form-actions">
            <button type="button" className="btn btn-primary" onClick={() => save('inquiry', inq)}>
              Save
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}

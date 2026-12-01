import { useState } from 'react'
import { useAuth, atLeast } from '../lib/auth'
import { del, patch, post, errorText } from '../lib/api'
import { useDraft, useLoad } from '../lib/hooks'
import { ago } from '../lib/format'
import type { Note } from '../lib/types'
import { Empty, Loaded } from '../ui/bits'
import { Icon } from '../ui/Icon'
import { useFeedback } from '../ui/feedback'

/** Team-only notes on an inquiry, client or project. Clients never see these. */
export function Notes({ type, id }: { type: 'inquiry' | 'client' | 'project'; id: string }) {
  const { user } = useAuth()
  const { toast, confirm } = useFeedback()
  const state = useLoad<{ notes: Note[] }>(`/notes?type=${type}&id=${id}`)
  const [text, setText, draft] = useDraft(`note.${type}.${id}`, '')
  const [busy, setBusy] = useState(false)
  const add = async () => {
    if (!text.trim()) return
    setBusy(true)
    try {
      await post('/notes', { type, id, body: text })
      setText('')
      draft.clear()
      state.reload()
    } catch (err) {
      toast(errorText(err), 'bad')
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="card notes">
      <div className="card-head">
        <h2>
          <Icon name="lock" size={14} /> Team notes
        </h2>
        <span className="faint">Only the team sees these</span>
      </div>
      <div className="card-body stack">
        <div className="note-compose">
          <textarea
            rows={2}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Add a note for the team"
            aria-label="New note"
          />
          <button
            type="button"
            className="btn btn-sm btn-primary"
            disabled={!text.trim() || busy}
            onClick={add}
          >
            Add note
          </button>
        </div>
        <Loaded state={state}>
          {({ notes }) =>
            notes.length ? (
              <ul className="note-list">
                {notes.map((n) => (
                  <li key={n.id} className={n.pinned ? 'pinned' : ''}>
                    <p className="pre">{n.body}</p>
                    <div className="row-between">
                      <span className="faint">
                        {n.authorName ?? 'Former member'} · {ago(n.createdAt)}
                      </span>
                      <span className="row">
                        <button
                          type="button"
                          className={`icon-btn ${n.pinned ? 'on' : ''}`}
                          aria-label={n.pinned ? 'Unpin' : 'Pin to top'}
                          onClick={async () => {
                            await patch(`/notes/${n.id}`, { pinned: !n.pinned })
                            state.reload()
                          }}
                        >
                          <Icon name="pin" size={15} />
                        </button>
                        {(n.authorId === user!.id || atLeast(user, 'admin')) && (
                          <button
                            type="button"
                            className="icon-btn"
                            aria-label="Delete note"
                            onClick={async () => {
                              if (
                                !(await confirm({
                                  title: 'Delete this note?',
                                  confirm: 'Delete',
                                  danger: true,
                                }))
                              )
                                return
                              await del(`/notes/${n.id}`)
                              state.reload()
                            }}
                          >
                            <Icon name="trash" size={15} />
                          </button>
                        )}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty icon="edit" title="No notes yet" />
            )
          }
        </Loaded>
      </div>
    </section>
  )
}

import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { isStaff, useAuth } from '../lib/auth'
import { del, get, patch, post, errorText } from '../lib/api'
import { useDraft, useInterval, useLoad, useMedia, useTitle } from '../lib/hooks'
import { ago, dateLong, time, online } from '../lib/format'
import type { ChatKind, ChatSummary, Message, Person } from '../lib/types'
import { Avatar, Empty, Input, Loaded, Segmented, Spinner } from '../ui/bits'
import { Dialog } from '../ui/Dialog'
import { Icon } from '../ui/Icon'
import { useFeedback } from '../ui/feedback'
import { usePulse } from './Portal'
import { useOpenSupport } from './Dashboard'

const REACTIONS = ['👍', '❤️', '😂', '🎉', '👀', '✅']
const KIND_LABEL: Record<ChatKind, string> = {
  direct: 'Direct',
  group: 'Group',
  project_client: 'Project',
  project_team: 'Team only',
  inquiry: 'Inquiry',
  support: 'General',
}

interface ChatMeta {
  chat: ChatSummary
  people: Person[]
  canManage: boolean
}

// ---- One conversation -------------------------------------------------------------------

export function ChatThread({
  chatId,
  embedded = false,
  onBack,
}: {
  chatId: string
  embedded?: boolean
  onBack?: () => void
}) {
  const { user } = useAuth()
  const { toast, confirm } = useFeedback()
  const pulse = usePulse()
  const meta = useLoad<ChatMeta>(`/chats/${chatId}`)
  const [messages, setMessages] = useState<Message[]>([])
  const [reads, setReads] = useState<{ userId: string; lastReadId: number }[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const rev = useRef(0)
  const lastRead = useRef(0)
  const scroller = useRef<HTMLDivElement>(null)
  const stick = useRef(true)
  const [text, setText, draft] = useDraft(`chat.${chatId}`, '')
  const [replyTo, setReplyTo] = useState<Message | null>(null)
  const [editing, setEditing] = useState<Message | null>(null)
  const [picker, setPicker] = useState<number | null>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const [manage, setManage] = useState(false)

  const merge = useCallback((incoming: Message[]) => {
    setMessages((old) => {
      const map = new Map(
        old.filter((m) => !m.pending || !incoming.some((x) => x.id === m.id)).map((m) => [m.id, m]),
      )
      for (const m of incoming) map.set(m.id, m)
      return [...map.values()].sort(
        (a, b) => (a.pending ? 1 : 0) - (b.pending ? 1 : 0) || a.id - b.id,
      )
    })
  }, [])

  // First page.
  useEffect(() => {
    setMessages([])
    setLoaded(false)
    setLoadError(null)
    rev.current = 0
    lastRead.current = 0
    stick.current = true
    get<{ messages: Message[]; rev: number; hasMore: boolean; reads: typeof reads }>(
      `/chats/${chatId}/messages`,
    )
      .then((r) => {
        setMessages(r.messages)
        setReads(r.reads)
        setHasMore(r.hasMore)
        rev.current = r.rev
        setLoaded(true)
      })
      .catch((err) => setLoadError(errorText(err)))
  }, [chatId])

  // Changes since the last rev: new, edited, deleted and reacted messages.
  const poll = useCallback(async () => {
    if (!loaded) return
    try {
      const r = await get<{ messages: Message[]; rev: number; reads: typeof reads }>(
        `/chats/${chatId}/messages?since=${rev.current}`,
      )
      if (r.messages.length) merge(r.messages)
      setReads(r.reads)
      rev.current = Math.max(rev.current, r.rev)
    } catch {
      /* next tick */
    }
  }, [chatId, loaded, merge])
  useInterval(poll, 3000, loaded)

  // Mark as read when new messages are on screen.
  const newest = messages.filter((m) => !m.pending).at(-1)?.id ?? 0
  useEffect(() => {
    if (!loaded || newest <= lastRead.current || document.visibilityState !== 'visible') return
    lastRead.current = newest
    post(`/chats/${chatId}/read`, { lastId: newest })
      .then(() => pulse.refresh())
      .catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newest, loaded, chatId])

  // Keep the view at the bottom unless the person scrolled up to read.
  useEffect(() => {
    const el = scroller.current
    if (el && stick.current) el.scrollTop = el.scrollHeight
  }, [messages])
  const onScroll = () => {
    const el = scroller.current
    if (el) stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
  }

  const loadOlder = async () => {
    const first = messages.find((m) => !m.pending)
    if (!first) return
    const el = scroller.current
    const before = el?.scrollHeight ?? 0
    const r = await get<{ messages: Message[]; hasMore: boolean }>(
      `/chats/${chatId}/messages?before=${first.id}`,
    )
    stick.current = false
    merge(r.messages)
    setHasMore(r.hasMore)
    requestAnimationFrame(() => {
      if (el) el.scrollTop = el.scrollHeight - before
    })
  }

  const sendBody = async (body: string, reply: Message | null, clientKey: string) => {
    try {
      const r = await post<{ id: number }>(`/chats/${chatId}/messages`, {
        body,
        replyTo: reply?.id,
        clientKey,
      })
      // A poll may have brought the real message first; then just drop the placeholder.
      setMessages((old) =>
        old.some((m) => m.id === r.id && m.clientKey !== clientKey)
          ? old.filter((m) => m.clientKey !== clientKey)
          : old.map((m) =>
              m.clientKey === clientKey ? { ...m, id: r.id, pending: false, failed: false } : m,
            ),
      )
      void poll()
    } catch (err) {
      setMessages((old) => old.map((m) => (m.clientKey === clientKey ? { ...m, failed: true } : m)))
      toast(errorText(err), 'bad')
    }
  }

  const send = async () => {
    const body = text.trim()
    if (!body) return
    if (editing) {
      const target = editing
      setEditing(null)
      setText('')
      setMessages((old) =>
        old.map((m) => (m.id === target.id ? { ...m, body, editedAt: Date.now() } : m)),
      )
      try {
        await patch(`/chats/${chatId}/messages/${target.id}`, { body })
      } catch (err) {
        toast(errorText(err), 'bad')
      }
      return
    }
    const clientKey = crypto.randomUUID()
    const temp: Message = {
      id: Number.MAX_SAFE_INTEGER - messages.length,
      kind: 'text',
      senderId: user!.id,
      senderName: user!.name,
      senderTone: user!.tone,
      senderRole: user!.role,
      body,
      replyTo: replyTo
        ? {
            id: replyTo.id,
            body: replyTo.body.slice(0, 140),
            name: replyTo.senderName,
            deleted: false,
          }
        : null,
      reactions: [],
      editedAt: null,
      deleted: false,
      createdAt: Date.now(),
      rev: 0,
      pending: true,
      clientKey,
    }
    stick.current = true
    setMessages((old) => [...old, temp])
    setText('')
    draft.clear()
    const reply = replyTo
    setReplyTo(null)
    await sendBody(body, reply, clientKey)
  }

  const retry = (m: Message) => {
    setMessages((old) =>
      old.map((x) => (x.clientKey === m.clientKey ? { ...x, failed: false } : x)),
    )
    void sendBody(m.body, null, m.clientKey!)
  }

  const react = async (m: Message, emoji: string) => {
    setPicker(null)
    try {
      await post(`/chats/${chatId}/messages/${m.id}/react`, { emoji })
      void poll()
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }

  const remove = async (m: Message) => {
    if (
      !(await confirm({
        title: 'Delete this message?',
        body: 'Everyone in the chat will see that a message was deleted.',
        confirm: 'Delete',
        danger: true,
      }))
    )
      return
    try {
      await del(`/chats/${chatId}/messages/${m.id}`)
      void poll()
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      e.key === 'Enter' &&
      !e.shiftKey &&
      !e.nativeEvent.isComposing &&
      window.matchMedia('(pointer: fine)').matches
    ) {
      e.preventDefault()
      void send()
    }
    if (e.key === 'Escape') {
      setReplyTo(null)
      if (editing) {
        setEditing(null)
        setText('')
      }
    }
  }

  // Auto-grow the box.
  useEffect(() => {
    const el = input.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`
  }, [text])

  const people = meta.data?.people ?? []
  const nameOf = (id: string) => people.find((p) => p.id === id)?.name ?? 'Someone'
  const myLast = [...messages]
    .reverse()
    .find((m) => m.senderId === user!.id && !m.pending && !m.deleted)
  const seenBy = myLast
    ? reads
        .filter((r) => r.userId !== user!.id && r.lastReadId >= myLast.id)
        .map((r) => nameOf(r.userId).split(' ')[0])
    : []
  const chat = meta.data?.chat
  const clientFacing = chat && ['project_client', 'inquiry', 'support'].includes(chat.kind)
  const others = people.filter((p) => p.id !== user!.id)

  return (
    <section className={`thread ${embedded ? 'thread-embedded' : ''}`} aria-label="Conversation">
      {!embedded && (
        <header className="thread-head">
          {onBack && (
            <button
              type="button"
              className="icon-btn thread-back"
              onClick={onBack}
              aria-label="Back to chats"
            >
              <Icon name="arrow-left" />
            </button>
          )}
          <div className="grow thread-title">
            <strong>{chat?.title ?? ' '}</strong>
            <span className="faint">
              {chat ? KIND_LABEL[chat.kind] : ''}
              {others.length ? ` · ${others.length + 1} people` : ''}
              {chat?.kind === 'direct' && others[0] && online(others[0].lastSeenAt)
                ? ' · online'
                : ''}
            </span>
          </div>
          {chat?.projectId && (
            <Link to={`/app/projects/${chat.projectId}`} className="btn btn-sm">
              <Icon name="folder" size={15} />
              <span className="hide-sm">Project</span>
            </Link>
          )}
          {chat?.inquiryId && (
            <Link to={`/app/inquiries/${chat.inquiryId}`} className="btn btn-sm">
              <Icon name="inbox" size={15} />
              <span className="hide-sm">Inquiry</span>
            </Link>
          )}
          <button
            type="button"
            className="icon-btn"
            onClick={() => setManage(true)}
            aria-label="People in this chat"
          >
            <Icon name="users" />
          </button>
        </header>
      )}

      <div className="thread-scroll" ref={scroller} onScroll={onScroll}>
        {loadError ? (
          <p className="form-error">{loadError}</p>
        ) : !loaded ? (
          <Spinner />
        ) : (
          <>
            {hasMore && (
              <button type="button" className="btn btn-sm load-older" onClick={loadOlder}>
                Load earlier messages
              </button>
            )}
            {!messages.some((m) => m.kind === 'text') && (
              <p className="thread-empty">No messages yet. Say hello.</p>
            )}
            {messages.map((m, i) => {
              const prev = messages[i - 1]
              const newDay =
                !prev ||
                new Date(prev.createdAt).toDateString() !== new Date(m.createdAt).toDateString()
              const grouped =
                !newDay &&
                prev &&
                prev.kind === 'text' &&
                m.kind === 'text' &&
                prev.senderId === m.senderId &&
                m.createdAt - prev.createdAt < 5 * 60_000
              const mine = m.senderId === user!.id
              return (
                <Fragment key={m.clientKey ?? m.id}>
                  {newDay && (
                    <div className="day-sep">
                      <span>
                        {new Date(m.createdAt).toDateString() === new Date().toDateString()
                          ? 'Today'
                          : dateLong(m.createdAt)}
                      </span>
                    </div>
                  )}
                  {m.kind === 'system' ? (
                    <p className="sys-msg">{m.body}</p>
                  ) : (
                    <div
                      className={`msg ${mine ? 'mine' : ''} ${grouped ? 'grouped' : ''} ${m.pending ? 'pending' : ''} ${m.failed ? 'failed' : ''}`}
                    >
                      {!mine && !grouped ? (
                        <Avatar
                          name={m.senderName ?? '?'}
                          tone={m.senderTone}
                          id={m.senderId ?? undefined}
                          photo={m.senderAvatarAt}
                          size={30}
                        />
                      ) : (
                        !mine && <span className="msg-gap" />
                      )}
                      <div className="msg-col">
                        {!mine && !grouped && (
                          <span className="msg-name">
                            {m.senderName ?? 'Former member'}
                            {clientFacing && m.senderRole && m.senderRole !== 'client' && (
                              <span className="msg-team">Sura</span>
                            )}
                          </span>
                        )}
                        <div className="msg-bubble">
                          {m.replyTo && (
                            <span className="msg-quote">
                              <strong>{m.replyTo.name ?? 'Someone'}</strong>
                              {m.replyTo.deleted ? <em>deleted message</em> : m.replyTo.body}
                            </span>
                          )}
                          {m.deleted ? (
                            <em className="faint">Message deleted</em>
                          ) : (
                            <span className="msg-text">{m.body}</span>
                          )}
                          <span className="msg-time" title={dateLong(m.createdAt)}>
                            {m.editedAt && !m.deleted ? 'edited · ' : ''}
                            {m.failed ? 'not sent' : m.pending ? 'sending' : time(m.createdAt)}
                          </span>
                        </div>
                        {m.reactions.length > 0 && (
                          <div className="msg-reacts">
                            {m.reactions.map((r) => (
                              <button
                                key={r.emoji}
                                type="button"
                                className={r.mine ? 'on' : ''}
                                onClick={() => react(m, r.emoji)}
                                title={r.userIds.map(nameOf).join(', ')}
                              >
                                {r.emoji} {r.count}
                              </button>
                            ))}
                          </div>
                        )}
                        {m.failed && (
                          <button
                            type="button"
                            className="btn btn-sm btn-danger msg-retry"
                            onClick={() => retry(m)}
                          >
                            <Icon name="refresh" size={14} />
                            Try again
                          </button>
                        )}
                        {mine && myLast?.id === m.id && seenBy.length > 0 && (
                          <span className="seen">Seen by {seenBy.join(', ')}</span>
                        )}
                      </div>
                      {!m.deleted && !m.pending && (
                        <div className="msg-tools">
                          <button
                            type="button"
                            className="icon-btn"
                            aria-label="React"
                            onClick={() => setPicker(picker === m.id ? null : m.id)}
                          >
                            <Icon name="smile" size={16} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            aria-label="Reply"
                            onClick={() => {
                              setReplyTo(m)
                              input.current?.focus()
                            }}
                          >
                            <Icon name="reply" size={16} />
                          </button>
                          {mine && (
                            <button
                              type="button"
                              className="icon-btn"
                              aria-label="Edit"
                              onClick={() => {
                                setEditing(m)
                                setText(m.body)
                                input.current?.focus()
                              }}
                            >
                              <Icon name="edit" size={16} />
                            </button>
                          )}
                          {(mine || user!.role === 'admin' || user!.role === 'superadmin') && (
                            <button
                              type="button"
                              className="icon-btn"
                              aria-label="Delete"
                              onClick={() => remove(m)}
                            >
                              <Icon name="trash" size={16} />
                            </button>
                          )}
                          {picker === m.id && (
                            <div className="react-picker">
                              {REACTIONS.map((e) => (
                                <button
                                  key={e}
                                  type="button"
                                  onClick={() => react(m, e)}
                                  aria-label={`React ${e}`}
                                >
                                  {e}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </Fragment>
              )
            })}
          </>
        )}
      </div>

      <div className="composer">
        {(replyTo || editing) && (
          <div className="composer-context">
            <Icon name={editing ? 'edit' : 'reply'} size={15} />
            <span className="grow">
              {editing
                ? 'Editing your message'
                : `Replying to ${replyTo!.senderName ?? 'message'}: `}
              {!editing && <span className="faint">{replyTo!.body.slice(0, 80)}</span>}
            </span>
            <button
              type="button"
              className="icon-btn"
              aria-label="Cancel"
              onClick={() => {
                setReplyTo(null)
                if (editing) {
                  setEditing(null)
                  setText('')
                }
              }}
            >
              <Icon name="x" size={15} />
            </button>
          </div>
        )}
        <div className="composer-row">
          <textarea
            ref={input}
            rows={1}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKey}
            placeholder={
              clientFacing && !isStaff(user) ? 'Write to the Sura team' : 'Write a message'
            }
            aria-label="Message"
            maxLength={4000}
          />
          <button
            type="button"
            className="btn btn-primary composer-send"
            onClick={send}
            disabled={!text.trim()}
            aria-label={editing ? 'Save edit' : 'Send'}
          >
            <Icon name={editing ? 'check' : 'send'} size={17} />
          </button>
        </div>
        <p className="composer-hint faint">Enter to send · Shift+Enter for a new line</p>
      </div>

      {meta.data && (
        <ChatPeople
          open={manage}
          onClose={() => setManage(false)}
          meta={meta.data}
          reload={meta.reload}
        />
      )}
    </section>
  )
}

function ChatPeople({
  open,
  onClose,
  meta,
  reload,
}: {
  open: boolean
  onClose: () => void
  meta: ChatMeta
  reload: () => void
}) {
  const { user } = useAuth()
  const { toast, confirm } = useFeedback()
  const navigate = useNavigate()
  const [title, setTitle] = useState(meta.chat.title)
  const [adding, setAdding] = useState<string[]>([])
  const staff = useLoad<{ people: Person[] }>(open && meta.canManage ? '/people?role=staff' : null)
  const inChat = new Set(meta.people.map((p) => p.id))
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="People in this chat"
      kicker={KIND_LABEL[meta.chat.kind]}
    >
      <div className="stack">
        {meta.canManage && (
          <form
            className="row"
            onSubmit={async (e) => {
              e.preventDefault()
              try {
                await patch(`/chats/${meta.chat.id}`, { title })
                reload()
                toast('Group renamed')
              } catch (err) {
                toast(errorText(err), 'bad')
              }
            }}
          >
            <Input
              label="Group name"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="grow"
            />
            <button className="btn" style={{ alignSelf: 'flex-end' }}>
              Save
            </button>
          </form>
        )}
        <div className="list people-list">
          {meta.people.map((p) => (
            <div key={p.id} className="list-item">
              <Avatar
                name={p.name}
                tone={p.tone}
                id={p.id}
                photo={p.avatarAt}
                size={32}
                lastSeen={p.lastSeenAt}
              />
              <div className="grow">
                <div className="list-title">
                  {p.name}
                  {p.id === user!.id && <span className="faint"> (you)</span>}
                </div>
                <div className="list-sub">
                  {p.role === 'client' ? (p.company ?? 'Client') : (p.title ?? 'Sura team')}
                </div>
              </div>
              <span className="faint">
                {online(p.lastSeenAt) ? 'online' : p.lastSeenAt ? ago(p.lastSeenAt) : ''}
              </span>
            </div>
          ))}
        </div>
        {meta.canManage && staff.data && (
          <div className="stack-sm">
            <span className="label">Add people</span>
            <div className="chips">
              {staff.data.people
                .filter((p) => !inChat.has(p.id))
                .map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`chip ${adding.includes(p.id) ? 'on' : ''}`}
                    onClick={() =>
                      setAdding((a) =>
                        a.includes(p.id) ? a.filter((x) => x !== p.id) : [...a, p.id],
                      )
                    }
                  >
                    {p.name}
                  </button>
                ))}
            </div>
            {adding.length > 0 && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={async () => {
                  await post(`/chats/${meta.chat.id}/members`, { userIds: adding })
                  setAdding([])
                  reload()
                }}
              >
                Add {adding.length}
              </button>
            )}
          </div>
        )}
        {meta.chat.kind === 'group' && (
          <button
            type="button"
            className="btn btn-danger"
            onClick={async () => {
              if (
                !(await confirm({
                  title: 'Leave this group?',
                  body: 'You can be added back by anyone in it.',
                  confirm: 'Leave',
                  danger: true,
                }))
              )
                return
              await del(`/chats/${meta.chat.id}/members/me`)
              navigate('/app/messages')
            }}
          >
            Leave group
          </button>
        )}
        {meta.chat.kind !== 'direct' && meta.chat.kind !== 'group' && (
          <p className="faint">
            Everyone who can open this{' '}
            {meta.chat.kind === 'support'
              ? 'client'
              : meta.chat.kind.startsWith('project')
                ? 'project'
                : 'inquiry'}{' '}
            sees this chat.
          </p>
        )}
      </div>
    </Dialog>
  )
}

// ---- The Messages page: list + thread ---------------------------------------------------

function NewChat({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { toast } = useFeedback()
  const staff = useLoad<{ people: Person[] }>(open ? '/people?role=staff' : null)
  const [picked, setPicked] = useState<string[]>([])
  const [title, setTitle] = useState('')
  const [q, setQ] = useState('')
  const start = async () => {
    try {
      const { id } = await post<{ id: string }>('/chats', {
        userIds: picked,
        kind: picked.length > 1 ? 'group' : 'direct',
        title: title || undefined,
      })
      onClose()
      setPicked([])
      setTitle('')
      navigate(`/app/messages/${id}`)
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }
  const list = (staff.data?.people ?? []).filter(
    (p) => p.id !== user!.id && p.name.toLowerCase().includes(q.toLowerCase()),
  )
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="New team chat"
      footer={
        <button
          type="button"
          className="btn btn-primary"
          disabled={!picked.length || (picked.length > 1 && !title.trim())}
          onClick={start}
        >
          {picked.length > 1 ? 'Make group' : 'Open chat'}
        </button>
      }
    >
      <div className="stack">
        <div className="search">
          <Icon name="search" size={16} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Find someone"
            aria-label="Find someone"
          />
        </div>
        <Loaded state={staff}>
          {() =>
            list.length ? (
              <div className="list people-list">
                {list.map((p) => (
                  <label key={p.id} className="list-item pick">
                    <input
                      type="checkbox"
                      checked={picked.includes(p.id)}
                      onChange={() =>
                        setPicked((a) =>
                          a.includes(p.id) ? a.filter((x) => x !== p.id) : [...a, p.id],
                        )
                      }
                    />
                    <Avatar
                      name={p.name}
                      tone={p.tone}
                      id={p.id}
                      photo={p.avatarAt}
                      size={30}
                      lastSeen={p.lastSeenAt}
                    />
                    <span className="grow">
                      <span className="list-title">{p.name}</span>
                      <br />
                      <span className="list-sub">{p.title ?? p.role}</span>
                    </span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="muted">
                No one else on the team yet. Invite people from the Team page.
              </p>
            )
          }
        </Loaded>
        {picked.length > 1 && (
          <Input
            label="Group name"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Launch crew"
          />
        )}
      </div>
    </Dialog>
  )
}

type Filter = 'all' | 'team' | 'clients' | 'unread'

export function Messages() {
  useTitle('Messages')
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const openSupport = useOpenSupport()
  const narrow = useMedia('(max-width: 860px)')
  const state = useLoad<{ chats: ChatSummary[] }>('/chats')
  const [filter, setFilter] = useState<Filter>('all')
  const [q, setQ] = useState('')
  const [newChat, setNewChat] = useState(false)
  const staff = isStaff(user)

  useInterval(state.reload, 10_000)
  useEffect(() => {
    if (params.get('support') === '1' && !staff) {
      setParams({}, { replace: true })
      void openSupport()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const chats = useMemo(() => {
    const list = state.data?.chats ?? []
    const needle = q.trim().toLowerCase()
    return list.filter(
      (c) =>
        (filter === 'all' ||
          (filter === 'unread' && c.unread > 0) ||
          (filter === 'team' && ['direct', 'group', 'project_team'].includes(c.kind)) ||
          (filter === 'clients' && ['project_client', 'inquiry', 'support'].includes(c.kind))) &&
        (!needle ||
          c.title.toLowerCase().includes(needle) ||
          (c.lastBody ?? '').toLowerCase().includes(needle)),
    )
  }, [state.data, filter, q])

  const showList = !narrow || !id
  const showThread = !narrow || Boolean(id)
  const hasSupport = state.data?.chats.some((c) => c.kind === 'support')

  return (
    <div className="messages">
      {showList && (
        <aside className="chat-list">
          <div className="chat-list-head">
            <h1>Messages</h1>
            {staff ? (
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => setNewChat(true)}
              >
                <Icon name="plus" size={15} />
                New
              </button>
            ) : (
              !hasSupport && (
                <button type="button" className="btn btn-sm btn-primary" onClick={openSupport}>
                  Message the team
                </button>
              )
            )}
          </div>
          <div className="chat-list-tools">
            <div className="search">
              <Icon name="search" size={16} />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search chats"
                aria-label="Search chats"
              />
            </div>
            {staff && (
              <Segmented
                label="Show"
                value={filter}
                onChange={setFilter}
                options={[
                  { value: 'all', label: 'All' },
                  { value: 'unread', label: 'Unread' },
                  { value: 'team', label: 'Team' },
                  { value: 'clients', label: 'Clients' },
                ]}
              />
            )}
          </div>
          <div className="chat-rows">
            <Loaded state={state}>
              {() =>
                chats.length ? (
                  chats.map((c) => (
                    <Link
                      key={c.id}
                      to={`/app/messages/${c.id}`}
                      replace={Boolean(id)}
                      className={`chat-row ${c.id === id ? 'on' : ''} ${c.unread ? 'unread' : ''}`}
                    >
                      <ChatIcon c={c} />
                      <span className="grow chat-row-main">
                        <span className="row-between">
                          <span className="chat-row-title">{c.title}</span>
                          <span className="faint chat-row-time">{ago(c.lastMessageAt)}</span>
                        </span>
                        <span className="row-between">
                          <span className="chat-row-last">
                            {c.lastKind === 'system' ? (
                              <em>{c.lastBody}</em>
                            ) : c.lastBody ? (
                              `${c.lastSender === user!.name ? 'You' : (c.lastSender?.split(' ')[0] ?? '')}: ${c.lastBody}`
                            ) : (
                              <em>No messages yet</em>
                            )}
                          </span>
                          {c.unread > 0 && <span className="side-badge">{c.unread}</span>}
                        </span>
                      </span>
                    </Link>
                  ))
                ) : (
                  <Empty
                    icon="chat"
                    title={q || filter !== 'all' ? 'No chats match' : 'No chats yet'}
                  >
                    {staff
                      ? 'Start one with the New button. Project and inquiry chats show up here too.'
                      : 'Your project and inquiry chats will show up here.'}
                  </Empty>
                )
              }
            </Loaded>
          </div>
        </aside>
      )}
      {showThread &&
        (id ? (
          <ChatThread
            key={id}
            chatId={id}
            onBack={narrow ? () => navigate('/app/messages') : undefined}
          />
        ) : (
          <div className="thread thread-placeholder">
            <Empty icon="chat" title="Pick a chat">
              {staff
                ? 'Or start a new one with someone on the team.'
                : 'Choose a conversation on the left.'}
            </Empty>
          </div>
        ))}
      {staff && <NewChat open={newChat} onClose={() => setNewChat(false)} />}
    </div>
  )
}

function ChatIcon({ c }: { c: ChatSummary }) {
  if (c.kind === 'direct' && c.members.length) {
    const other = c.members.find((m) => m.name === c.title) ?? c.members[0]!
    return (
      <Avatar
        name={other.name}
        tone={other.tone}
        id={other.id}
        photo={other.avatarAt}
        size={40}
        lastSeen={other.lastSeenAt}
      />
    )
  }
  const icon =
    c.kind === 'group'
      ? 'users'
      : c.kind === 'inquiry'
        ? 'inbox'
        : c.kind === 'support'
          ? 'chat'
          : c.kind === 'project_team'
            ? 'lock'
            : 'folder'
  return (
    <span className="chat-icon">
      <Icon name={icon} size={18} />
    </span>
  )
}

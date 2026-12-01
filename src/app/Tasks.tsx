import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useAuth } from '../lib/auth'
import { del, get, patch, post, errorText } from '../lib/api'
import { useLoad, useTitle } from '../lib/hooks'
import { ago, due } from '../lib/format'
import type { Priority, ProjectBundle, Task, TaskStatus } from '../lib/types'
import {
  Avatar,
  Empty,
  Input,
  Loaded,
  PageHead,
  Segmented,
  Select,
  STATUS_LABEL,
  TextArea,
} from '../ui/bits'
import { Dialog } from '../ui/Dialog'
import { Icon } from '../ui/Icon'
import { useFeedback } from '../ui/feedback'

const COLUMNS: TaskStatus[] = ['todo', 'doing', 'review', 'done']
const PRIORITIES: Priority[] = ['low', 'normal', 'high', 'urgent']

function TaskCard({
  t,
  onOpen,
  onMove,
  draggable,
}: {
  t: Task
  onOpen: () => void
  onMove?: (s: TaskStatus) => void
  draggable?: boolean
}) {
  const d = due(t.dueDate)
  const idx = COLUMNS.indexOf(t.status)
  return (
    <div
      className={`task-card prio-edge-${t.priority}`}
      draggable={draggable}
      onDragStart={(e) => e.dataTransfer.setData('text/task', t.id)}
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onOpen()}
    >
      <p className="task-title">{t.title}</p>
      <div className="task-meta">
        {t.priority !== 'normal' && (
          <span
            className={`pill pill-${t.priority === 'urgent' ? 'bad' : t.priority === 'high' ? 'warn' : 'muted'}`}
          >
            {STATUS_LABEL[t.priority]}
          </span>
        )}
        {d && t.status !== 'done' && (
          <span className={`faint ${d.overdue ? 'text-bad' : d.soon ? 'text-warn' : ''}`}>
            {d.relative}
          </span>
        )}
        {t.comments > 0 && (
          <span className="faint row" style={{ gap: 3 }}>
            <Icon name="chat" size={13} />
            {t.comments}
          </span>
        )}
        <span className="grow" />
        {t.assigneeName && <Avatar name={t.assigneeName} size={22} />}
      </div>
      {onMove && (
        <div className="task-move" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="icon-btn"
            disabled={idx === 0}
            onClick={() => onMove(COLUMNS[idx - 1]!)}
            aria-label="Move left"
          >
            <Icon name="chevron-left" size={15} />
          </button>
          <button
            type="button"
            className="icon-btn"
            disabled={idx === COLUMNS.length - 1}
            onClick={() => onMove(COLUMNS[idx + 1]!)}
            aria-label="Move right"
          >
            <Icon name="chevron-right" size={15} />
          </button>
        </div>
      )}
    </div>
  )
}

export function TaskBoard({ b, reload }: { b: ProjectBundle; reload: () => void }) {
  const { toast } = useFeedback()
  const [params, setParams] = useSearchParams()
  const [view, setView] = useState<'board' | 'list'>('board')
  const [who, setWho] = useState('anyone')
  const [quick, setQuick] = useState('')
  const [over, setOver] = useState<TaskStatus | null>(null)
  const openId = params.get('task')
  const setOpen = (id: string | null) => {
    const next = new URLSearchParams(params)
    if (id) next.set('task', id)
    else next.delete('task')
    setParams(next, { replace: true })
  }
  const team = b.members.filter((m) => m.projectRole !== 'client')
  const tasks = b.tasks.filter(
    (t) => who === 'anyone' || (who === 'none' ? !t.assigneeId : t.assigneeId === who),
  )

  const move = async (t: Task, status: TaskStatus) => {
    try {
      await patch(`/projects/${b.project.id}/tasks/${t.id}`, { status })
      reload()
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }
  const add = async (status: TaskStatus = 'todo') => {
    if (!quick.trim()) return
    try {
      await post(`/projects/${b.project.id}/tasks`, { title: quick, status })
      setQuick('')
      reload()
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }

  return (
    <div className="stack">
      <div className="toolbar">
        <form
          className="quick-add grow"
          onSubmit={(e) => {
            e.preventDefault()
            void add()
          }}
        >
          <Icon name="plus" size={16} />
          <input
            value={quick}
            onChange={(e) => setQuick(e.target.value)}
            placeholder="Add a task and press Enter"
            aria-label="New task"
          />
        </form>
        <select
          value={who}
          onChange={(e) => setWho(e.target.value)}
          aria-label="Filter by person"
          className="store-select"
        >
          <option value="anyone">Everyone</option>
          <option value="none">Not assigned</option>
          {team.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
        <Segmented
          label="View"
          value={view}
          onChange={setView}
          options={[
            { value: 'board', label: 'Board', icon: 'board' },
            { value: 'list', label: 'List', icon: 'list' },
          ]}
        />
      </div>
      {view === 'board' ? (
        <div className="board">
          {COLUMNS.map((col) => {
            const items = tasks.filter((t) => t.status === col)
            return (
              <section
                key={col}
                className={`board-col ${over === col ? 'over' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault()
                  setOver(col)
                }}
                onDragLeave={() => setOver(null)}
                onDrop={(e) => {
                  setOver(null)
                  const id = e.dataTransfer.getData('text/task')
                  const t = b.tasks.find((x) => x.id === id)
                  if (t && t.status !== col) void move(t, col)
                }}
              >
                <header>
                  <span>{STATUS_LABEL[col]}</span>
                  <span className="faint">{items.length}</span>
                </header>
                <div className="board-items">
                  {items.map((t) => (
                    <TaskCard
                      key={t.id}
                      t={t}
                      onOpen={() => setOpen(t.id)}
                      onMove={(s) => move(t, s)}
                      draggable
                    />
                  ))}
                  {!items.length && <p className="board-empty">Drop tasks here</p>}
                </div>
              </section>
            )
          })}
        </div>
      ) : tasks.length ? (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Task</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Who</th>
                <th>Due</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((t) => {
                const d = due(t.dueDate)
                return (
                  <tr key={t.id} className="clickable" onClick={() => setOpen(t.id)}>
                    <td className={t.status === 'done' ? 'done-text' : ''}>{t.title}</td>
                    <td>{STATUS_LABEL[t.status]}</td>
                    <td>{STATUS_LABEL[t.priority]}</td>
                    <td>{t.assigneeName ?? <span className="faint">—</span>}</td>
                    <td className={d?.overdue && t.status !== 'done' ? 'text-bad' : ''}>
                      {d?.label ?? <span className="faint">—</span>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card">
          <Empty icon="check" title="No tasks" />
        </div>
      )}
      {openId && (
        <TaskDialog
          projectId={b.project.id}
          task={b.tasks.find((t) => t.id === openId) ?? null}
          team={team}
          onClose={() => setOpen(null)}
          reload={reload}
        />
      )}
    </div>
  )
}

interface Comment {
  id: string
  body: string
  authorName: string | null
  tone: number
  createdAt: number
}

export function TaskDialog({
  projectId,
  task,
  team,
  onClose,
  reload,
}: {
  projectId: string
  task: Task | null
  team: { id: string; name: string }[]
  onClose: () => void
  reload: () => void
}) {
  const { toast, confirm } = useFeedback()
  const [f, setF] = useState(() => ({
    title: task?.title ?? '',
    description: task?.description ?? '',
    status: task?.status ?? 'todo',
    priority: task?.priority ?? 'normal',
    assigneeId: task?.assigneeId ?? '',
    dueDate: task?.dueDate ?? '',
  }))
  const [comments, setComments] = useState<Comment[] | null>(null)
  const [comment, setComment] = useState('')
  const base = `/projects/${projectId}/tasks/${task?.id}`
  useEffect(() => {
    if (task)
      get<{ comments: Comment[] }>(`${base}/comments`)
        .then((r) => setComments(r.comments))
        .catch(() => setComments([]))
  }, [task, base])
  if (!task)
    return (
      <Dialog open onClose={onClose} title="Task not found">
        <p className="muted">It may have been deleted.</p>
      </Dialog>
    )
  const save = async () => {
    try {
      await patch(base, { ...f, assigneeId: f.assigneeId || null, dueDate: f.dueDate || null })
      reload()
      onClose()
      toast('Task saved')
    } catch (err) {
      toast(errorText(err), 'bad')
    }
  }
  return (
    <Dialog
      open
      onClose={onClose}
      title="Task"
      kicker={`Added ${ago(task.createdAt)}`}
      wide
      footer={
        <>
          <button
            type="button"
            className="btn btn-danger"
            style={{ marginRight: 'auto' }}
            onClick={async () => {
              if (!(await confirm({ title: 'Delete this task?', confirm: 'Delete', danger: true })))
                return
              await del(base)
              reload()
              onClose()
            }}
          >
            Delete
          </button>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={save}>
            Save
          </button>
        </>
      }
    >
      <div className="task-dialog">
        <div className="stack">
          <Input
            label="Title"
            value={f.title}
            onChange={(e) => setF({ ...f, title: e.target.value })}
          />
          <TextArea
            label="Details"
            optional
            rows={5}
            value={f.description}
            onChange={(e) => setF({ ...f, description: e.target.value })}
          />
          <div className="stack-sm">
            <span className="label">Comments</span>
            {comments === null ? (
              <p className="faint">Loading…</p>
            ) : comments.length ? (
              <ul className="comments">
                {comments.map((c) => (
                  <li key={c.id}>
                    <Avatar name={c.authorName ?? '?'} tone={c.tone} size={26} />
                    <div>
                      <span className="faint">
                        <strong>{c.authorName}</strong> · {ago(c.createdAt)}
                      </span>
                      <p className="pre">{c.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="faint">No comments yet.</p>
            )}
            <div className="note-compose">
              <textarea
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Write a comment"
                aria-label="Comment"
              />
              <button
                type="button"
                className="btn btn-sm"
                disabled={!comment.trim()}
                onClick={async () => {
                  await post(`${base}/comments`, { body: comment })
                  setComment('')
                  const r = await get<{ comments: Comment[] }>(`${base}/comments`)
                  setComments(r.comments)
                  reload()
                }}
              >
                Comment
              </button>
            </div>
          </div>
        </div>
        <div className="stack">
          <Select
            label="Status"
            value={f.status}
            onChange={(e) => setF({ ...f, status: e.target.value as TaskStatus })}
            options={COLUMNS.map((c) => ({ value: c, label: STATUS_LABEL[c]! }))}
          />
          <Select
            label="Priority"
            value={f.priority}
            onChange={(e) => setF({ ...f, priority: e.target.value as Priority })}
            options={PRIORITIES.map((p) => ({ value: p, label: STATUS_LABEL[p]! }))}
          />
          <Select
            label="Assigned to"
            value={f.assigneeId}
            onChange={(e) => setF({ ...f, assigneeId: e.target.value })}
            options={[
              { value: '', label: 'Nobody' },
              ...team.map((m) => ({ value: m.id, label: m.name })),
            ]}
          />
          <Input
            label="Due"
            type="date"
            value={f.dueDate}
            onChange={(e) => setF({ ...f, dueDate: e.target.value })}
          />
        </div>
      </div>
    </Dialog>
  )
}

export function MyTasks() {
  useTitle('My tasks')
  const { user } = useAuth()
  const state = useLoad<{ tasks: Task[] }>('/tasks/mine')
  const [show, setShow] = useState<'open' | 'done'>('open')
  const groups = useMemo(() => {
    const list = (state.data?.tasks ?? []).filter((t) =>
      show === 'open' ? t.status !== 'done' : t.status === 'done',
    )
    const today = new Date().toISOString().slice(0, 10)
    const out: [string, Task[]][] = [
      ['Late', list.filter((t) => t.dueDate && t.dueDate < today)],
      ['Today', list.filter((t) => t.dueDate === today)],
      ['Coming up', list.filter((t) => t.dueDate && t.dueDate > today)],
      ['No date', list.filter((t) => !t.dueDate)],
    ]
    return show === 'open'
      ? out.filter(([, l]) => l.length)
      : [['Done this week', list] as [string, Task[]]]
  }, [state.data, show])
  return (
    <div className="app-page">
      <PageHead title="My tasks">Everything assigned to you, across all projects.</PageHead>
      <Segmented
        label="Show"
        value={show}
        onChange={setShow}
        options={[
          { value: 'open', label: 'To do' },
          { value: 'done', label: 'Done' },
        ]}
      />
      <div className="stack-lg my-tasks">
        <Loaded state={state}>
          {() =>
            groups.some(([, l]) => l.length) ? (
              groups.map(([label, list]) => (
                <section key={label}>
                  <h2 className={`dash-title ${label === 'Late' ? 'text-bad' : ''}`}>
                    {label} <span className="faint">{list.length}</span>
                  </h2>
                  <div className="card list">
                    {list.map((t) => {
                      const d = due(t.dueDate)
                      return (
                        <Link
                          key={t.id}
                          to={`/app/projects/${t.projectId}?tab=tasks&task=${t.id}`}
                          className="list-item"
                        >
                          <span className={`prio prio-${t.priority}`} />
                          <div className="grow">
                            <div className={`list-title ${t.status === 'done' ? 'done-text' : ''}`}>
                              {t.title}
                            </div>
                            <div className="list-sub">
                              {t.projectName} · {STATUS_LABEL[t.status]}
                            </div>
                          </div>
                          {d && (
                            <span
                              className={`nowrap faint ${d.overdue && t.status !== 'done' ? 'text-bad' : ''}`}
                            >
                              {d.label}
                            </span>
                          )}
                        </Link>
                      )
                    })}
                  </div>
                </section>
              ))
            ) : (
              <div className="card">
                <Empty
                  icon="check"
                  title={
                    show === 'open'
                      ? `Nothing on your plate, ${user!.name.split(' ')[0]}`
                      : 'Nothing finished this week yet'
                  }
                />
              </div>
            )
          }
        </Loaded>
      </div>
    </div>
  )
}

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type InputHTMLAttributes,
  type TextareaHTMLAttributes,
  type SelectHTMLAttributes,
} from 'react'
import { Link } from 'react-router'
import { Icon, type IconName } from './Icon'
import { initials, online, photoUrl } from '../lib/format'

// Small building blocks used everywhere. Keep new UI made from these so it all matches.

export function Field({
  label,
  hint,
  error,
  optional,
  children,
  className = '',
}: {
  label: string
  hint?: ReactNode
  error?: string | null
  optional?: boolean
  children: (id: string, describedBy?: string) => ReactNode
  className?: string
}) {
  const id = useId()
  const desc = error ? `${id}-err` : hint ? `${id}-hint` : undefined
  return (
    <div className={`field ${error ? 'has-error' : ''} ${className}`}>
      <label htmlFor={id}>
        {label}
        {optional && <span className="optional"> optional</span>}
      </label>
      {children(id, desc)}
      {error ? (
        <p className="field-error" id={`${id}-err`}>
          {error}
        </p>
      ) : hint ? (
        <p className="field-hint" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
    </div>
  )
}

type Base = {
  label: string
  hint?: ReactNode
  error?: string | null
  optional?: boolean
  className?: string
}

export function Input({
  label,
  hint,
  error,
  optional,
  className,
  ...rest
}: Base & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Field label={label} hint={hint} error={error} optional={optional} className={className}>
      {(id, d) => (
        <input id={id} aria-describedby={d} aria-invalid={error ? true : undefined} {...rest} />
      )}
    </Field>
  )
}

export function Password({
  label,
  hint,
  error,
  className,
  ...rest
}: Base & InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false)
  return (
    <Field label={label} hint={hint} error={error} className={className}>
      {(id, d) => (
        <div className="input-with-btn">
          <input
            id={id}
            type={show ? 'text' : 'password'}
            aria-describedby={d}
            aria-invalid={error ? true : undefined}
            {...rest}
          />
          <button
            type="button"
            className="icon-btn"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? 'Hide password' : 'Show password'}
          >
            <Icon name={show ? 'eye-off' : 'eye'} size={17} />
          </button>
        </div>
      )}
    </Field>
  )
}

export function TextArea({
  label,
  hint,
  error,
  optional,
  className,
  ...rest
}: Base & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <Field label={label} hint={hint} error={error} optional={optional} className={className}>
      {(id, d) => (
        <textarea
          id={id}
          aria-describedby={d}
          aria-invalid={error ? true : undefined}
          rows={4}
          {...rest}
        />
      )}
    </Field>
  )
}

export function Select({
  label,
  hint,
  error,
  optional,
  className,
  options,
  ...rest
}: Base &
  SelectHTMLAttributes<HTMLSelectElement> & {
    options: (string | { value: string; label: string })[]
  }) {
  return (
    <Field label={label} hint={hint} error={error} optional={optional} className={className}>
      {(id, d) => (
        <select id={id} aria-describedby={d} {...rest}>
          {options.map((o) =>
            typeof o === 'string' ? (
              <option key={o} value={o}>
                {o}
              </option>
            ) : (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ),
          )}
        </select>
      )}
    </Field>
  )
}

/**
 * A dropdown where one choice (say "Other") turns the same box into a text field.
 * Nothing is picked at first: `placeholder` shows as grey text and isn't in the list.
 */
export function SelectOrType({
  label,
  hint,
  error,
  optional,
  className,
  options,
  other,
  value,
  onChange,
  text,
  onText,
  placeholder = 'Pick one',
  textPlaceholder,
  maxLength = 60,
}: Base & {
  options: string[]
  /** The option that lets people type their own. Must be one of `options`. */
  other: string
  value: string
  onChange: (v: string) => void
  text: string
  onText: (v: string) => void
  placeholder?: string
  textPlaceholder?: string
  maxLength?: number
}) {
  const input = useRef<HTMLInputElement>(null)
  const justPicked = useRef(false)
  const shown = options.includes(value) ? value : ''
  const typing = shown === other
  // Move to the text box when "other" was just picked, not when a saved draft opens on it.
  useEffect(() => {
    if (typing && justPicked.current) input.current?.focus()
    justPicked.current = false
  }, [typing])
  return (
    <Field label={label} hint={hint} error={error} optional={optional} className={className}>
      {(id, d) => (
        <div className={`pick ${typing ? 'is-typing' : ''}`}>
          {/* The select stays first so React keeps the same element when the text box appears. */}
          <select
            id={typing ? undefined : id}
            aria-label={typing ? `${label}: change choice` : undefined}
            aria-describedby={typing ? undefined : d}
            className={shown ? '' : 'is-empty'}
            value={shown}
            onChange={(e) => {
              justPicked.current = e.target.value === other
              onChange(e.target.value)
            }}
          >
            <option value="" disabled hidden>
              {placeholder}
            </option>
            {options.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
          {typing && (
            <>
              <span className="pick-prefix" aria-hidden="true">
                {other}:
              </span>
              <input
                ref={input}
                id={id}
                aria-describedby={d}
                value={text}
                onChange={(e) => onText(e.target.value)}
                placeholder={textPlaceholder}
                maxLength={maxLength}
              />
            </>
          )}
        </div>
      )}
    </Field>
  )
}

function useMultiPick(options: string[], value: string[], onChange: (v: string[]) => void) {
  const [custom, setCustom] = useState('')
  const all = [...options, ...value.filter((v) => !options.includes(v))]
  const toggle = (o: string) =>
    onChange(value.includes(o) ? value.filter((v) => v !== o) : [...value, o])
  const add = () => {
    const v = custom.trim()
    if (v && !value.includes(v)) onChange([...value, v])
    setCustom('')
  }
  return { custom, setCustom, all, toggle, add }
}

/** Tick several from a list set out in even columns, or type your own. */
export function CheckGrid({
  label,
  options,
  value,
  onChange,
  allowCustom = false,
  placeholder = 'Add your own',
}: {
  label: string
  options: string[]
  value: string[]
  onChange: (v: string[]) => void
  allowCustom?: boolean
  placeholder?: string
}) {
  const id = useId()
  const { custom, setCustom, all, toggle, add } = useMultiPick(options, value, onChange)
  return (
    <div className="field">
      <span className="label" id={id}>
        {label}
      </span>
      <div className="check-grid" role="group" aria-labelledby={id}>
        {all.map((o) => (
          <label key={o} className={`check-cell ${value.includes(o) ? 'on' : ''}`}>
            <input type="checkbox" checked={value.includes(o)} onChange={() => toggle(o)} />
            <span>{o}</span>
          </label>
        ))}
        {allowCustom && (
          <span className="check-add">
            <input
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  add()
                }
              }}
              placeholder={placeholder}
              aria-label={placeholder}
              maxLength={60}
            />
            <button
              type="button"
              className="icon-btn"
              onClick={add}
              aria-label="Add"
              disabled={!custom.trim()}
            >
              <Icon name="plus" size={16} />
            </button>
          </span>
        )}
      </div>
    </div>
  )
}

/** Pick several from a list, or type your own. */
export function Chips({
  options,
  value,
  onChange,
  allowCustom = false,
  placeholder = 'Add your own',
}: {
  options: string[]
  value: string[]
  onChange: (v: string[]) => void
  allowCustom?: boolean
  placeholder?: string
}) {
  const { custom, setCustom, all, toggle, add } = useMultiPick(options, value, onChange)
  return (
    <div className="chips">
      {all.map((o) => (
        <button
          type="button"
          key={o}
          className={`chip ${value.includes(o) ? 'on' : ''}`}
          aria-pressed={value.includes(o)}
          onClick={() => toggle(o)}
        >
          {value.includes(o) && <Icon name="check" size={14} />}
          {o}
        </button>
      ))}
      {allowCustom && (
        <span className="chip-add">
          <input
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                add()
              }
            }}
            placeholder={placeholder}
            aria-label={placeholder}
            maxLength={60}
          />
          <button
            type="button"
            className="icon-btn"
            onClick={add}
            aria-label="Add"
            disabled={!custom.trim()}
          >
            <Icon name="plus" size={16} />
          </button>
        </span>
      )}
    </div>
  )
}

export function Avatar({
  name,
  tone = 0,
  size = 32,
  lastSeen,
  id,
  photo,
  src,
}: {
  name: string
  tone?: number
  size?: number
  lastSeen?: number | null
  /** With `photo` (the account's avatarAt), shows their profile photo instead of initials. */
  id?: string
  photo?: number | null
  /** A picture to show right now, e.g. one picked but not saved yet. */
  src?: string | null
}) {
  const url = src ?? (id && photo ? photoUrl(id, photo) : null)
  return (
    <span
      className={`avatar tone-${tone % 8} ${url ? 'avatar-photo' : ''}`}
      style={{ '--size': `${size}px` } as React.CSSProperties}
      aria-hidden="true"
    >
      {url ? <img src={url} alt="" loading="lazy" /> : initials(name)}
      {lastSeen !== undefined && online(lastSeen) && <span className="avatar-dot" />}
    </span>
  )
}

const STATUS_TONE: Record<string, string> = {
  new: 'info',
  talking: 'warn',
  proposal: 'warn',
  won: 'ok',
  lost: 'muted',
  archived: 'muted',
  planning: 'info',
  design: 'warn',
  building: 'warn',
  review: 'info',
  launched: 'ok',
  on_hold: 'muted',
  cancelled: 'muted',
  todo: 'muted',
  doing: 'warn',
  done: 'ok',
  requested: 'info',
  agreed: 'ok',
  in_progress: 'warn',
  declined: 'muted',
  pending: 'warn',
  approved: 'ok',
  changes: 'bad',
  draft: 'muted',
  sent: 'info',
  accepted: 'ok',
  paid: 'ok',
  void: 'muted',
  published: 'ok',
  hidden: 'muted',
  upcoming: 'muted',
  current: 'warn',
  low: 'muted',
  normal: 'muted',
  high: 'warn',
  urgent: 'bad',
  active: 'ok',
  suspended: 'bad',
}

export const STATUS_LABEL: Record<string, string> = {
  new: 'New',
  talking: 'Talking',
  proposal: 'Proposal sent',
  won: 'Won',
  lost: 'Lost',
  archived: 'Archived',
  planning: 'Planning',
  design: 'Design',
  building: 'Building',
  review: 'Review',
  launched: 'Launched',
  on_hold: 'On hold',
  cancelled: 'Cancelled',
  todo: 'To do',
  doing: 'Doing',
  done: 'Done',
  requested: 'Requested',
  agreed: 'Agreed',
  in_progress: 'In progress',
  declined: 'Declined',
  pending: 'Waiting',
  approved: 'Approved',
  changes: 'Changes asked',
  draft: 'Draft',
  sent: 'Sent',
  accepted: 'Accepted',
  paid: 'Paid',
  void: 'Void',
  published: 'Live',
  hidden: 'Hidden',
  upcoming: 'Upcoming',
  current: 'Now',
  low: 'Low',
  normal: 'Normal',
  high: 'High',
  urgent: 'Urgent',
  active: 'Active',
  suspended: 'Paused',
}

export function Status({ value, label }: { value: string; label?: string }) {
  return (
    <span className={`pill pill-${STATUS_TONE[value] ?? 'muted'}`}>
      {label ?? STATUS_LABEL[value] ?? value}
    </span>
  )
}

export function Empty({
  icon = 'inbox',
  title,
  children,
  action,
}: {
  icon?: IconName
  title: string
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Icon name={icon} size={22} />
      </span>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  )
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="spinner-wrap" role="status">
      <span className="spinner" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </div>
  )
}

export function Problem({ text, retry }: { text: string; retry?: () => void }) {
  return (
    <div className="problem" role="alert">
      <Icon name="x" size={16} />
      <span>{text}</span>
      {retry && (
        <button type="button" className="btn btn-sm" onClick={retry}>
          Try again
        </button>
      )}
    </div>
  )
}

/** Loading → error → content, the same way on every page. */
export function Loaded<T>({
  state,
  children,
}: {
  state: { data: T | null; error: string | null; loading: boolean; reload: () => void }
  children: (data: T) => ReactNode
}) {
  if (state.data) return <>{children(state.data)}</>
  if (state.error) return <Problem text={state.error} retry={state.reload} />
  return <Spinner />
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
}: {
  tabs: { id: T; label: string; count?: number; icon?: IconName }[]
  value: T
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={value === t.id}
          className={`tab ${value === t.id ? 'on' : ''}`}
          onClick={() => onChange(t.id)}
        >
          {t.icon && <Icon name={t.icon} size={16} />}
          {t.label}
          {t.count ? <span className="tab-count">{t.count}</span> : null}
        </button>
      ))}
    </div>
  )
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string; icon?: IconName }[]
  value: T
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          className={value === o.value ? 'on' : ''}
          onClick={() => onChange(o.value)}
          title={o.label}
        >
          {o.icon && <Icon name={o.icon} size={16} />}
          <span className={o.icon ? 'seg-text' : ''}>{o.label}</span>
        </button>
      ))}
    </div>
  )
}

export function Progress({ value, label }: { value: number; label?: string }) {
  return (
    <div
      className="progress"
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? 'Progress'}
    >
      <span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  )
}

export function Stars({
  value,
  onChange,
  size = 18,
}: {
  value: number
  onChange?: (n: number) => void
  size?: number
}) {
  return (
    <span
      className={`stars ${onChange ? 'stars-input' : ''}`}
      role={onChange ? 'radiogroup' : 'img'}
      aria-label={`${value} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((n) =>
        onChange ? (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} star${n > 1 ? 's' : ''}`}
            className={n <= value ? 'on' : ''}
            onClick={() => onChange(n)}
          >
            <Icon name="star" size={size} />
          </button>
        ) : (
          <span key={n} className={n <= value ? 'on' : ''}>
            <Icon name="star" size={size} />
          </span>
        ),
      )}
    </span>
  )
}

export function Back({ to, label = 'Back' }: { to: string; label?: string }) {
  return (
    <Link to={to} className="back-link">
      <Icon name="arrow-left" size={16} />
      {label}
    </Link>
  )
}

export function PageHead({
  title,
  kicker,
  children,
  actions,
}: {
  title: string
  kicker?: string
  children?: ReactNode
  actions?: ReactNode
}) {
  return (
    <header className="page-head">
      <div>
        {kicker && <p className="kicker">{kicker}</p>}
        <h1>{title}</h1>
        {children && <div className="page-sub">{children}</div>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  )
}

export function CopyButton({
  text,
  label = 'Copy',
  onCopied,
}: {
  text: string
  label?: string
  onCopied?: () => void
}) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      className="btn btn-sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setDone(true)
          onCopied?.()
          window.setTimeout(() => setDone(false), 1800)
        } catch {
          window.prompt('Copy this:', text)
        }
      }}
    >
      <Icon name={done ? 'check' : 'copy'} size={15} />
      {done ? 'Copied' : label}
    </button>
  )
}

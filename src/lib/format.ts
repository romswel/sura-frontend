import type { Role } from './types'

const MIN = 60_000
const HOUR = 60 * MIN
const DAY = 24 * HOUR

export function ago(ms: number | null | undefined) {
  if (!ms) return ''
  const diff = Date.now() - ms
  if (diff < MIN) return 'just now'
  if (diff < HOUR) return `${Math.floor(diff / MIN)}m ago`
  if (diff < DAY) return `${Math.floor(diff / HOUR)}h ago`
  if (diff < 7 * DAY) return `${Math.floor(diff / DAY)}d ago`
  return dateShort(ms)
}

export const dateShort = (ms: number | string) =>
  new Date(ms).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: sameYear(ms) ? undefined : 'numeric',
  })

export const dateLong = (ms: number | string) =>
  new Date(ms).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })

export const time = (ms: number) =>
  new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })

export const dateTime = (ms: number) => `${dateShort(ms)}, ${time(ms)}`

const sameYear = (ms: number | string) => new Date(ms).getFullYear() === new Date().getFullYear()

/** "2026-12-20" → "Dec 20" and whether it's past. */
export function due(date: string | null) {
  if (!date) return null
  const d = new Date(`${date}T23:59:59`)
  const days = Math.ceil((d.getTime() - Date.now()) / DAY)
  return {
    label: dateShort(`${date}T12:00:00`),
    overdue: days < 0,
    soon: days >= 0 && days <= 3,
    relative:
      days < 0 ? `${-days}d late` : days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days}d`,
  }
}

export function money(amount: number, currency = 'PHP') {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(amount)
  } catch {
    return `${currency} ${amount.toLocaleString()}`
  }
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('') || '?'

export const ROLE_LABEL: Record<Role, string> = {
  superadmin: 'Owner',
  admin: 'Admin',
  employee: 'Team',
  client: 'Client',
}

export const plural = (n: number, word: string, many = `${word}s`) =>
  `${n} ${n === 1 ? word : many}`

export function online(lastSeen: number | null | undefined) {
  return Boolean(lastSeen && Date.now() - lastSeen < 15 * MIN)
}

/** The name to show in the app: the nickname if they picked one, else their first name. */
export const shownName = (u: { name: string; nickname?: string | null }) =>
  u.nickname?.trim() || u.name.split(' ')[0] || u.name

/** Where a profile photo lives. `v` changes on every upload so the browser can cache it. */
export const photoUrl = (id: string, avatarAt: number) => `/api/auth/avatar/${id}?v=${avatarAt}`

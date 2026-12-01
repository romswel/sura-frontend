// Every call to the Sura API goes through here. The API lives on the same site under /api
// (Vite proxies it in dev, a Pages Function forwards it in production), so the session cookie
// just works and never touches JavaScript.

export class ApiError extends Error {
  status: number
  field?: string
  constructor(status: number, message: string, field?: string) {
    super(message)
    this.status = status
    this.field = field
  }
}

type Options = { method?: string; body?: unknown; signal?: AbortSignal }

let onSignedOut: (() => void) | null = null
export const setSignedOutHandler = (fn: () => void) => {
  onSignedOut = fn
}

export async function api<T = unknown>(path: string, opts: Options = {}): Promise<T> {
  const method = opts.method ?? (opts.body === undefined ? 'GET' : 'POST')
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: opts.body === undefined ? undefined : { 'content-type': 'application/json' },
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      signal: opts.signal,
    })
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err
    throw new ApiError(0, 'Can’t reach Sura right now. Check your connection and try again.')
  }
  const text = await res.text()
  let data: unknown
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = null
  }
  if (!res.ok) {
    const body = (data ?? {}) as { error?: string; field?: string }
    if (res.status === 401 && onSignedOut && !path.startsWith('/auth/login')) onSignedOut()
    throw new ApiError(
      res.status,
      body.error ?? `Something went wrong (${res.status}).`,
      body.field,
    )
  }
  return data as T
}

export const get = <T>(path: string, signal?: AbortSignal) => api<T>(path, { signal })
export const post = <T>(path: string, body: unknown = {}) => api<T>(path, { method: 'POST', body })
export const patch = <T>(path: string, body: unknown = {}) =>
  api<T>(path, { method: 'PATCH', body })
export const put = <T>(path: string, body: unknown = {}) => api<T>(path, { method: 'PUT', body })
export const del = <T>(path: string) => api<T>(path, { method: 'DELETE' })

export const errorText = (err: unknown) =>
  err instanceof Error ? err.message : 'Something went wrong. Please try again.'

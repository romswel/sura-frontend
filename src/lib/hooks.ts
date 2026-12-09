import { useCallback, useEffect, useRef, useState } from 'react'
import { get, errorText } from './api'

/** Load something from the API. `reload()` fetches again; `setData` updates it in place. */
export function useLoad<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(Boolean(path))
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!path) return
    const ctrl = new AbortController()
    setLoading(true)
    get<T>(path, ctrl.signal)
      .then((d) => {
        setData(d)
        setError(null)
      })
      .catch((err) => {
        if ((err as Error).name !== 'AbortError') setError(errorText(err))
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false)
      })
    return () => ctrl.abort()
  }, [path, tick])

  const reload = useCallback(() => setTick((t) => t + 1), [])
  return { data, error, loading, reload, setData }
}

/** Run `fn` every `ms` while the tab is visible. Runs once right away when the tab comes back. */
export function useInterval(fn: () => void, ms: number, enabled = true) {
  const saved = useRef(fn)
  useEffect(() => {
    saved.current = fn
  }, [fn])
  useEffect(() => {
    if (!enabled) return
    let id: number | undefined
    const start = () => {
      stop()
      id = window.setInterval(() => saved.current(), ms)
    }
    const stop = () => id && window.clearInterval(id)
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        saved.current()
        start()
      } else stop()
    }
    if (document.visibilityState === 'visible') start()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [ms, enabled])
}

/**
 * Keeps what someone types if they leave or refresh. Stored in localStorage under
 * "sura.draft.<key>" for 7 days. Never use it for passwords or vault secrets.
 */
export function useDraft<T>(key: string | null, initial: T) {
  const storageKey = key ? `sura.draft.${key}` : null
  const [value, setValue] = useState<T>(() => {
    if (!storageKey) return initial
    try {
      const raw = localStorage.getItem(storageKey)
      if (!raw) return initial
      const saved = JSON.parse(raw) as { at: number; value: T }
      if (Date.now() - saved.at > 7 * 86_400_000) return initial
      return saved.value
    } catch {
      return initial
    }
  })
  const [restored] = useState(() => {
    try {
      return Boolean(storageKey && localStorage.getItem(storageKey))
    } catch {
      return false
    }
  })
  useEffect(() => {
    if (!storageKey) return
    const id = window.setTimeout(() => {
      try {
        localStorage.setItem(storageKey, JSON.stringify({ at: Date.now(), value }))
      } catch {
        /* storage full or blocked: typing still works */
      }
    }, 400)
    return () => window.clearTimeout(id)
  }, [storageKey, value])
  const clear = useCallback(() => {
    if (storageKey)
      try {
        localStorage.removeItem(storageKey)
      } catch {
        /* ignore */
      }
  }, [storageKey])
  return [value, setValue, { clear, restored }] as const
}

export function clearAllDrafts() {
  try {
    for (const k of Object.keys(localStorage))
      if (k.startsWith('sura.draft.')) localStorage.removeItem(k)
  } catch {
    /* ignore */
  }
}

export function useTitle(title: string | undefined) {
  useEffect(() => {
    if (title) document.title = `${title} · Sura`
  }, [title])
}

export function useMedia(query: string) {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const m = window.matchMedia(query)
    const fn = () => setMatch(m.matches)
    m.addEventListener('change', fn)
    return () => m.removeEventListener('change', fn)
  }, [query])
  return match
}

/**
 * Becomes true the first time the element scrolls into view, and stays true. Use it for
 * one-time reveal animations: put the hidden state in CSS and switch it with a class.
 */
export function useSeen<T extends Element>(threshold = 0.25) {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(
    () => typeof window === 'undefined' || !('IntersectionObserver' in window),
  )
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        io.disconnect()
        setSeen(true)
      },
      { threshold },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [seen, threshold])
  return [ref, seen] as const
}

import { useEffect, useState } from 'react'

// Theme choice is stored under "sura.theme": "dark" (default), "light" or "system".
// public/theme-init.js applies it before the first paint so the page never flashes.

export type ThemeChoice = 'dark' | 'light' | 'system'
const KEY = 'sura.theme'
const EVENT = 'sura:theme'

const read = (): ThemeChoice => {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'light' || v === 'system' ? v : 'dark'
  } catch {
    return 'dark'
  }
}

const media = () => window.matchMedia('(prefers-color-scheme: light)')

export function applyTheme(choice: ThemeChoice) {
  const resolved = choice === 'system' ? (media().matches ? 'light' : 'dark') : choice
  document.documentElement.dataset.theme = resolved
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', resolved === 'light' ? '#f4f4f1' : '#0c0d0e')
}

export function useTheme() {
  const [choice, setChoice] = useState<ThemeChoice>(read)
  useEffect(() => {
    applyTheme(choice)
    if (choice !== 'system') return
    const m = media()
    const fn = () => applyTheme('system')
    m.addEventListener('change', fn)
    return () => m.removeEventListener('change', fn)
  }, [choice])
  // Keep every theme switch on the page (header, footer, settings) and other tabs in sync.
  useEffect(() => {
    const fromStorage = (e: StorageEvent) => e.key === KEY && setChoice(read())
    const fromPage = (e: Event) => setChoice((e as CustomEvent<ThemeChoice>).detail)
    window.addEventListener('storage', fromStorage)
    window.addEventListener(EVENT, fromPage)
    return () => {
      window.removeEventListener('storage', fromStorage)
      window.removeEventListener(EVENT, fromPage)
    }
  }, [])
  const set = (next: ThemeChoice) => {
    try {
      localStorage.setItem(KEY, next)
    } catch {
      /* private mode: still works for this visit */
    }
    setChoice(next)
    window.dispatchEvent(new CustomEvent(EVENT, { detail: next }))
  }
  return [choice, set] as const
}

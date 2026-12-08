import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'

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

const resolve = (choice: ThemeChoice) =>
  choice === 'system' ? (media().matches ? 'light' : 'dark') : choice

/**
 * Runs `change` so the new theme grows as a circle from where the switch was clicked until it
 * covers the screen. Falls back to a plain switch where the browser can't do it, when the colors
 * don't actually change, or when the person asked for less motion.
 */
function reveal(next: ThemeChoice, from: { x: number; y: number } | undefined, change: () => void) {
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> }
  }
  if (
    !from ||
    !doc.startViewTransition ||
    resolve(next) === document.documentElement.dataset.theme ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return change()
  const root = document.documentElement
  const radius = Math.hypot(
    Math.max(from.x, window.innerWidth - from.x),
    Math.max(from.y, window.innerHeight - from.y),
  )
  // The class turns off the browser's default cross-fade (see base.css).
  root.classList.add('theme-reveal')
  const done = () => root.classList.remove('theme-reveal')
  const transition = doc.startViewTransition(change)
  // Keep the class until the browser is completely finished, or its cross-fade starts up late.
  transition.finished.then(done, done)
  transition.ready
    .then(() => {
      root.animate(
        {
          clipPath: [
            `circle(0px at ${from.x}px ${from.y}px)`,
            `circle(${radius}px at ${from.x}px ${from.y}px)`,
          ],
        },
        {
          duration: 550,
          easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      )
    })
    .catch(() => {
      /* the browser skipped the animation; the theme has still changed */
    })
}

export function applyTheme(choice: ThemeChoice) {
  const resolved = resolve(choice)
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
  /** Pass the click position as `from` to have the new theme spread out from that point. */
  const set = (next: ThemeChoice, from?: { x: number; y: number }) => {
    try {
      localStorage.setItem(KEY, next)
    } catch {
      /* private mode: still works for this visit */
    }
    reveal(next, from, () => {
      // Everything must be on the page before the browser takes its "after" picture.
      applyTheme(next)
      flushSync(() => {
        setChoice(next)
        window.dispatchEvent(new CustomEvent(EVENT, { detail: next }))
      })
    })
  }
  return [choice, set] as const
}

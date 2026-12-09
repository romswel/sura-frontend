import { useEffect, useRef, useState } from 'react'
import { Icon, type IconName } from '../ui/Icon'

export interface Perk {
  icon: IconName
  title: string
  text: string
}

// Timing for the first-view reveal, in ms.
const BOX_GAP = 320 // between one box appearing and the next
const TYPE_START = 260 // after a box appears, before its title starts typing
const TITLE_CHAR = 32
const TEXT_PAUSE = 140 // between title and text
const TEXT_CHAR = 14

function plan(items: Perk[]) {
  return items.map((p, i) => {
    const appear = i * BOX_GAP
    const title = appear + TYPE_START
    const text = title + p.title.length * TITLE_CHAR + TEXT_PAUSE
    return { appear, title, text, end: text + p.text.length * TEXT_CHAR }
  })
}

function count(t: number, start: number, perChar: number, length: number) {
  if (t <= start) return 0
  return Math.min(length, Math.floor((t - start) / perChar))
}

function Typed({ text, shown, typing }: { text: string; shown: number; typing: boolean }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.slice(0, shown)}
        {typing && <span className="type-caret" />}
        <span className="type-rest">{text.slice(shown)}</span>
      </span>
    </>
  )
}

const stillPage = () =>
  typeof window === 'undefined' ||
  !('IntersectionObserver' in window) ||
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function Perks({ items }: { items: Perk[] }) {
  const ref = useRef<HTMLDivElement>(null)
  // -1: waiting to be seen. Infinity: finished (or no motion).
  const [t, setT] = useState(() => (stillPage() ? Infinity : -1))
  const steps = plan(items)
  const total = Math.max(0, ...steps.map((s) => s.end))

  useEffect(() => {
    const el = ref.current
    if (!el || stillPage()) return
    let frame = 0
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        seen.disconnect()
        const start = performance.now()
        const tick = (now: number) => {
          const elapsed = now - start
          if (elapsed >= total) return setT(Infinity)
          setT(elapsed)
          frame = requestAnimationFrame(tick)
        }
        frame = requestAnimationFrame(tick)
      },
      { threshold: 0.35 },
    )
    seen.observe(el)
    return () => {
      seen.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [total])

  return (
    <div ref={ref} className="perks">
      {items.map((p, i) => {
        const s = steps[i]!
        const title = count(t, s.title, TITLE_CHAR, p.title.length)
        const text = count(t, s.text, TEXT_CHAR, p.text.length)
        const titleTyping = t >= s.title && title < p.title.length
        const textTyping = t >= s.text - TEXT_PAUSE && t < s.end && !titleTyping
        return (
          <div key={p.title} className={`perk${t >= s.appear ? ' on' : ''}`}>
            <span className="perk-icon">
              <Icon name={p.icon} size={20} />
            </span>
            <h3>
              <Typed text={p.title} shown={title} typing={titleTyping} />
            </h3>
            <p className="muted">
              <Typed text={p.text} shown={text} typing={textTyping} />
            </p>
          </div>
        )
      })}
    </div>
  )
}

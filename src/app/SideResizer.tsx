import { useEffect, useState } from 'react'

// The portal sidebar's width: drag the handle on its right edge, use the arrow keys on it, or
// double-click it to go back to the default. Saved per browser under "sura.sideWidth".
// Dragging it narrower than MIN snaps it to icons only (SIDE_COLLAPSED).

const KEY = 'sura.sideWidth'
export const SIDE_DEFAULT = 248
export const SIDE_COLLAPSED = 68
const MIN = 200
const MAX = 400
// Below this the panel snaps to icons only; between it and MIN it stays at MIN.
const SNAP = 150
const clamp = (n: number) =>
  n < SNAP ? SIDE_COLLAPSED : Math.min(MAX, Math.max(MIN, Math.round(n)))

const read = () => {
  try {
    const n = Number(localStorage.getItem(KEY))
    return n ? clamp(n) : SIDE_DEFAULT
  } catch {
    return SIDE_DEFAULT
  }
}

export function useSideWidth() {
  const [width, setWidth] = useState(read)
  useEffect(() => {
    try {
      localStorage.setItem(KEY, String(width))
    } catch {
      /* private mode: still works for this visit */
    }
  }, [width])
  return [width, (n: number) => setWidth(clamp(n))] as const
}

export function SideResizer({ width, onChange }: { width: number; onChange: (n: number) => void }) {
  const [dragging, setDragging] = useState(false)

  const start = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    e.preventDefault()
    const handle = e.currentTarget
    handle.setPointerCapture(e.pointerId)
    const startX = e.clientX
    const startW = width
    setDragging(true)
    document.documentElement.classList.add('side-resizing')
    const move = (ev: PointerEvent) => onChange(startW + ev.clientX - startX)
    const end = () => {
      setDragging(false)
      document.documentElement.classList.remove('side-resizing')
      handle.removeEventListener('pointermove', move)
      handle.removeEventListener('pointerup', end)
      handle.removeEventListener('pointercancel', end)
    }
    handle.addEventListener('pointermove', move)
    handle.addEventListener('pointerup', end)
    handle.addEventListener('pointercancel', end)
  }

  return (
    <div
      className={`side-resizer ${dragging ? 'on' : ''}`}
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize sidebar"
      aria-valuemin={SIDE_COLLAPSED}
      aria-valuemax={MAX}
      aria-valuenow={width}
      tabIndex={0}
      title="Drag to resize. Drag far left for icons only. Double-click to reset."
      onPointerDown={start}
      onDoubleClick={() => onChange(SIDE_DEFAULT)}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 40 : 16
        if (e.key === 'ArrowLeft') onChange(width === MIN ? SIDE_COLLAPSED : width - step)
        else if (e.key === 'ArrowRight' && width === SIDE_COLLAPSED) onChange(MIN)
        else if (e.key === 'ArrowRight') onChange(width + step)
        else if (e.key === 'Home') onChange(SIDE_COLLAPSED)
        else if (e.key === 'End') onChange(MAX)
        else return
        e.preventDefault()
      }}
    />
  )
}

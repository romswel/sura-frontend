import { useEffect, useRef } from 'react'

// The moving background of the home hero: a sheet of dots seen at an angle. The dots drift
// toward you on slow waves, and the mouse leaves a soft swell that follows it and one slow ring that fades as it spreads.
// Drawn on a canvas. The dot color is the `--dots` token (the canvas's CSS `color`).

/** How far above the top edge the horizon sits, in canvas heights. Bigger = flatter look. */
const HORIZON = 0.9
const Z_NEAR = 1 / (1 + HORIZON)
const Z_FAR = 1 / HORIZON
const MAX_RIPPLES = 8
const RIPPLE_LIFE = 3.4 // seconds
const RIPPLE_SPEED = 0.2 // how fast a ring spreads, in ground units per second
const RIPPLE_WIDTH = 0.075 // how wide the one rounded ring is
const SWELL = 12 // height of the slow waves, in pixels at the far edge

interface Ripple {
  x: number
  z: number
  born: number
}

export function DotField() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0
    let h = 0
    let color = ''
    let frame = 0
    let onScreen = true
    let clock = 0 // seconds of animation so far (stops while off screen)
    let last = 0
    const ripples: Ripple[] = []
    // Where the mouse is on the "ground", and how strongly it presses (fades in and out).
    // `soft` trails behind the real position so the swell glides instead of snapping.
    const mouse = {
      x: 0,
      z: 0,
      softX: 0,
      softZ: 0,
      over: false,
      press: 0,
      sx: -1,
      sy: -1,
      spawned: 0,
    }

    const readColor = () => {
      color = getComputedStyle(canvas).color
    }

    const resize = () => {
      const r = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = r.width
      h = r.height
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h)
      if (w < 2 || h < 2) return
      ctx.fillStyle = color

      const cx = w / 2
      const horizonY = -h * HORIZON
      // Dots are about `far` px apart in the distance and twice that up close.
      const far = Math.max(18, Math.min(26, w / 64))
      const stepX = (far * Z_FAR) / h
      const stepZ = (far * 2.3 * Z_NEAR * Z_NEAR) / h
      const cols = Math.ceil(w / far) + 2
      const rows = Math.ceil((Z_FAR - Z_NEAR * 0.9) / stepZ) + 1
      const drift = ((t * 0.62) % 1) * stepZ // rows slide toward you, one step every ~1.6s
      const unit = 1 / h // one screen pixel at z = 1, in ground units

      // Work out each ring's strength once per frame.
      const live: { x: number; z: number; front: number; power: number }[] = []
      for (let i = ripples.length - 1; i >= 0; i--) {
        const age = t - ripples[i]!.born
        if (age > RIPPLE_LIFE) ripples.splice(i, 1)
        else
          live.push({
            x: ripples[i]!.x,
            z: ripples[i]!.z,
            front: age * RIPPLE_SPEED,
            // Eases in over the first third of a second, then dies away slowly.
            power: Math.exp(-age * 1.1) * Math.min(1, age * 3),
          })
      }

      for (let row = 0; row < rows; row++) {
        const z = Z_FAR - row * stepZ - drift
        if (z <= 0.05) continue
        const scale = h / z
        const depth = (Z_FAR - z) / (Z_FAR - Z_NEAR) // 0 far away, 1 at your feet
        const fadeIn = Math.min(1, depth / 0.12) // new rows appear softly at the back
        if (fadeIn <= 0) continue

        for (let col = 0; col < cols; col++) {
          const x = (col - (cols - 1) / 2) * stepX
          const sx = cx + x * scale
          if (sx < -12 || sx > w + 12) continue

          // The slow swell everything rides on.
          let y =
            SWELL *
            unit *
            (0.6 * Math.sin(x * 8 + t * 0.7) * Math.cos(z * 13 - t * 0.55) +
              0.4 * Math.sin(x * 4.3 + z * 9 - t * 0.9))
          let glow = 0

          // A slow ring from each place the mouse has been.
          for (let k = 0; k < live.length; k++) {
            const r = live[k]!
            const d = Math.hypot(x - r.x, z - r.z)
            const off = (d - r.front) / RIPPLE_WIDTH
            if (off > 2.5 || off < -2.5) continue
            // One rounded crest, not a train of sharp rings.
            const wave = r.power * Math.exp(-d * 3) * Math.exp(-off * off)
            y += 5 * unit * wave
            glow += wave * 0.22
          }

          // A wide, low swell that glides after the mouse.
          if (mouse.press > 0.01) {
            const d2 = (x - mouse.softX) ** 2 + (z - mouse.softZ) ** 2
            const near = Math.exp(-d2 / 0.013) * mouse.press
            y += 6 * unit * near
            glow += near * 0.28
          }

          const sy = horizonY + scale - y * scale
          if (sy < -8 || sy > h + 8) continue
          const crest = y / (SWELL * unit) // roughly -1..1 on the swell
          const alpha = Math.min(1, (0.2 + 0.42 * depth) * (0.8 + 0.3 * crest) * fadeIn + glow)
          const radius = 0.75 + 1.05 * depth + Math.min(0.7, glow * 1.4)
          ctx.globalAlpha = alpha
          ctx.beginPath()
          ctx.arc(sx, sy, radius, 0, 6.2832)
          ctx.fill()
        }
      }
      ctx.globalAlpha = 1
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0)
      last = now
      clock += dt
      mouse.press += ((mouse.over ? 1 : 0) - mouse.press) * Math.min(1, dt * 3)
      const follow = Math.min(1, dt * 4.5)
      mouse.softX += (mouse.x - mouse.softX) * follow
      mouse.softZ += (mouse.z - mouse.softZ) * follow
      draw(clock)
      frame = onScreen ? requestAnimationFrame(tick) : 0
    }
    const start = () => {
      if (still || frame) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }

    // The canvas sits behind the page and takes no clicks, so follow the mouse on the window.
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const r = canvas.getBoundingClientRect()
      const sx = e.clientX - r.left
      const sy = e.clientY - r.top
      const wasOver = mouse.over
      mouse.over = sx >= 0 && sx <= r.width && sy >= 0 && sy <= r.height
      if (!mouse.over) return
      // Turn the screen position back into a place on the ground.
      const z = r.height / (sy + r.height * HORIZON)
      mouse.x = ((sx - r.width / 2) * z) / r.height
      mouse.z = z
      // Coming in from outside: start the swell here instead of sliding across the page.
      if (!wasOver && mouse.press < 0.05) {
        mouse.softX = mouse.x
        mouse.softZ = z
      }
      const moved = Math.hypot(sx - mouse.sx, sy - mouse.sy)
      const now = performance.now()
      if (moved > 90 || (moved > 12 && now - mouse.spawned > 500)) {
        mouse.sx = sx
        mouse.sy = sy
        mouse.spawned = now
        ripples.push({ x: mouse.x, z: mouse.z, born: clock })
        if (ripples.length > MAX_RIPPLES) ripples.shift()
      }
    }
    const onLeave = () => {
      mouse.over = false
    }

    readColor()
    resize()
    if (still) draw(0)

    const sizes = new ResizeObserver(() => {
      resize()
      if (still) draw(0)
    })
    sizes.observe(canvas)
    // The theme switch changes data-theme on <html>; pick up the new dot color.
    const themes = new MutationObserver(() => {
      readColor()
      if (still) draw(0)
    })
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    // Don't spend the battery while the hero is scrolled out of view.
    const seen = new IntersectionObserver(([entry]) => {
      onScreen = Boolean(entry?.isIntersecting)
      if (onScreen) start()
    })
    seen.observe(canvas)
    if (!still) {
      window.addEventListener('pointermove', onMove, { passive: true })
      document.documentElement.addEventListener('pointerleave', onLeave)
    }
    start()

    return () => {
      cancelAnimationFrame(frame)
      sizes.disconnect()
      themes.disconnect()
      seen.disconnect()
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return <canvas ref={ref} className="hero-dots" aria-hidden="true" />
}

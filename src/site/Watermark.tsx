import type { ReactNode } from 'react'

// One row is the word repeated, twice over, so sliding the sheet by half its width loops
// without a seam. 70 words per half and 90 rows cover the diagonal of a 2560 x 1440 screen.
const HALF = 'sura '.repeat(70)
const ROWS = 90

/**
 * A faint "sura sura sura" backdrop, set on a slant and drifting from bottom left to top
 * right. It sits behind whatever it wraps. The text layer is fixed to the screen and clipped
 * to the wrapped area, so it stays one screen big however long the page is.
 */
export function Watermark({ children }: { children: ReactNode }) {
  return (
    <div className="watermark-area">
      <div className="watermark" aria-hidden="true">
        <div className="watermark-tilt">
          <div className="watermark-sheet">
            {Array.from({ length: ROWS }, (_, i) => (
              <div key={i} className="watermark-row">
                <span>{HALF}</span>
                <span>{HALF}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      {children}
    </div>
  )
}

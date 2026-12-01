import { useEffect, useRef, type ReactNode } from 'react'
import { Icon } from './Icon'

// The one dialog style. Native <dialog>: Escape closes, focus is trapped and returned.
// On phones it slides up from the bottom as a sheet.

export function Dialog({
  open,
  onClose,
  title,
  kicker,
  children,
  footer,
  wide = false,
}: {
  open: boolean
  onClose: () => void
  title: string
  kicker?: string
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const closing = useRef(onClose)
  useEffect(() => {
    closing.current = onClose
  }, [onClose])

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className={`dialog ${wide ? 'dialog-wide' : ''}`}
      onCancel={(e) => {
        e.preventDefault()
        closing.current()
      }}
      onClick={(e) => {
        if (e.target === ref.current) closing.current()
      }}
    >
      {open && (
        <div className="dialog-inner">
          <header className="dialog-head">
            <div>
              {kicker && <p className="kicker">{kicker}</p>}
              <h2>{title}</h2>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={() => closing.current()}
              aria-label="Close"
            >
              <Icon name="x" />
            </button>
          </header>
          <div className="dialog-body">{children}</div>
          {footer && <footer className="dialog-foot">{footer}</footer>}
        </div>
      )}
    </dialog>
  )
}

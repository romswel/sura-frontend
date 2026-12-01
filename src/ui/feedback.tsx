import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { Dialog } from './Dialog'
import { Icon } from './Icon'

// useToast(): short notes in the corner. useConfirm(): "are you sure?" for anything that
// deletes, removes, sends to a client or signs someone out. Cancel is focused first.

type Toast = { id: number; text: string; tone: 'ok' | 'bad' | 'info' }
type ConfirmOpts = { title: string; body?: ReactNode; confirm?: string; danger?: boolean }

const FeedbackContext = createContext<{
  toast: (text: string, tone?: Toast['tone']) => void
  confirm: (opts: ConfirmOpts) => Promise<boolean>
} | null>(null)

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const [pending, setPending] = useState<ConfirmOpts | null>(null)
  const resolver = useRef<((v: boolean) => void) | null>(null)
  const seq = useRef(0)

  const toast = useCallback((text: string, tone: Toast['tone'] = 'ok') => {
    const id = ++seq.current
    setToasts((t) => [...t.slice(-3), { id, text, tone }])
    window.setTimeout(
      () => setToasts((t) => t.filter((x) => x.id !== id)),
      tone === 'bad' ? 6000 : 3500,
    )
  }, [])

  const confirm = useCallback((opts: ConfirmOpts) => {
    setPending(opts)
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve
    })
  }, [])

  const answer = (v: boolean) => {
    resolver.current?.(v)
    resolver.current = null
    setPending(null)
  }

  return (
    <FeedbackContext.Provider value={{ toast, confirm }}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.tone}`}>
            <Icon name={t.tone === 'bad' ? 'x' : t.tone === 'info' ? 'bell' : 'check'} size={16} />
            <span>{t.text}</span>
          </div>
        ))}
      </div>
      <Dialog
        open={Boolean(pending)}
        onClose={() => answer(false)}
        title={pending?.title ?? ''}
        footer={
          <>
            <button type="button" className="btn" autoFocus onClick={() => answer(false)}>
              Cancel
            </button>
            <button
              type="button"
              className={`btn ${pending?.danger ? 'btn-danger' : 'btn-primary'}`}
              onClick={() => answer(true)}
            >
              {pending?.confirm ?? 'Yes, continue'}
            </button>
          </>
        }
      >
        {typeof pending?.body === 'string' ? (
          <p className="muted">{pending.body}</p>
        ) : (
          pending?.body
        )}
      </Dialog>
    </FeedbackContext.Provider>
  )
}

export function useFeedback() {
  const ctx = useContext(FeedbackContext)
  if (!ctx) throw new Error('useFeedback needs FeedbackProvider')
  return ctx
}

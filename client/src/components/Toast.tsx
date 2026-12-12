import { useState, type ReactNode } from 'react'
import { useT } from '../i18n/useLanguage'
import { ToastContext } from './useToast'

type Message = { id: number; text: string }
type ToastProps = Message & { dismiss: (id: number) => void }
type ToastProviderProps = { children: ReactNode }

let nextId = 0

function Toast({ id, text, dismiss }: ToastProps) {
  const t = useT()

  return (
    <div className="toast pointer-events-auto flex items-center gap-3 rounded-xl border border-muted/70 bg-panel py-2 pl-4 pr-2 text-sm font-semibold text-light shadow-xl">
      <span className="flex-1 [overflow-wrap:anywhere]">{text}</span>
      <button type="button" className="header-button shrink-0 text-xl"
        aria-label={t('Close message')} onClick={() => dismiss(id)}>×</button>
    </div>
  )
}

export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<Message[]>([])

  function showToast(text: string) {
    const toast = { id: ++nextId, text }
    setToasts((current) => [...current.slice(-2), toast])
    // Each message has its own timer; removing an already closed message does nothing.
    setTimeout(() => dismiss(toast.id), 4000)
  }

  function dismiss(id: number) {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }

  return (
    <ToastContext value={showToast}>
      {children}
      {/* Announce only the addition, even when older messages are still visible. */}
      <div role="status" aria-live="polite" aria-atomic="false"
        className="pointer-events-none fixed inset-x-3 bottom-4 z-[1000] mx-auto grid max-w-sm gap-2 sm:left-auto sm:right-4 sm:w-full">
        {toasts.map(({ id, text }) => (
          <Toast key={id} id={id} text={text} dismiss={dismiss} />
        ))}
      </div>
    </ToastContext>
  )
}

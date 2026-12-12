import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useT } from '../i18n/LanguageProvider'

const ToastContext = createContext(null)

export function useToast() {
  return useContext(ToastContext)
}

function Toast({ id, text, dismiss }) {
  const t = useT()

  // Each message keeps its own timer when another message arrives.
  useEffect(() => {
    const timer = setTimeout(() => dismiss(id), 4000)
    return () => clearTimeout(timer)
  }, [id, dismiss])

  return (
    <div className="toast pointer-events-auto flex items-center gap-3 rounded-xl border border-muted/70 bg-panel py-2 pl-4 pr-2 text-sm font-semibold text-light shadow-xl">
      <span className="flex-1 [overflow-wrap:anywhere]">{text}</span>
      <button type="button" className="header-button shrink-0 text-xl"
        aria-label={t('Close message')} onClick={() => dismiss(id)}>×</button>
    </div>
  )
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const nextId = useRef(0)

  const showToast = useCallback((text) => {
    const toast = { id: ++nextId.current, text }
    setToasts((current) => [...current.slice(-2), toast])
  }, [])

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      {/* Announce only the addition, even when older messages are still visible. */}
      <div role="status" aria-live="polite" aria-atomic="false"
        className="pointer-events-none fixed inset-x-3 bottom-4 z-[1000] mx-auto grid max-w-sm gap-2 sm:left-auto sm:right-4 sm:w-full">
        {toasts.map(({ id, text }) => (
          <Toast key={id} id={id} text={text} dismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

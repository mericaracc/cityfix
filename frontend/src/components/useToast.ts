import { createContext, useContext } from 'react'

type ShowToast = (text: string) => void

export const ToastContext = createContext<ShowToast | null>(null)

export function useToast() {
  const showToast = useContext(ToastContext)
  if (!showToast) throw new Error('useToast needs a ToastProvider')
  return showToast
}

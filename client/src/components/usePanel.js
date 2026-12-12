import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

// Both header panels close when we navigate, click outside or tab away.
export default function usePanel() {
  const { key } = useLocation()
  const wrapper = useRef(null)
  const trigger = useRef(null)
  const [open, setOpen] = useState(false)

  useEffect(() => { setOpen(false) }, [key])

  useEffect(() => {
    if (!open) return
    function dismiss(event) {
      if (!wrapper.current.contains(event.target)) setOpen(false)
    }
    function escape(event) {
      if (event.key === 'Escape') {
        setOpen(false)
        trigger.current.focus()
      }
    }
    document.addEventListener('keydown', escape)
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('keydown', escape)
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [open])

  return { wrapper, trigger, open, setOpen }
}

import { useEffect, useRef, useState } from 'react'
import { useMatch } from 'react-router'

// Both header panels close when we navigate, click outside or tab away.
export default function usePanel() {
  const path = useMatch('*')?.pathname
  // Watch for focus leaving the panel and return it to the trigger on Escape.
  const wrapper = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  // Remember on which page the panel was opened: after navigating it counts as closed.
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn !== null && openOn === path

  function setOpen(value: boolean) {
    setOpenOn(value ? (path ?? '') : null)
  }

  useEffect(() => {
    if (!open) return
    function dismiss(event: Event) {
      if (event.target instanceof Node && !wrapper.current?.contains(event.target)) setOpenOn(null)
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpenOn(null)
        trigger.current?.focus()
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

  return { wrapper, trigger, open, setOpen, path }
}

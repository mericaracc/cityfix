import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { getNotifications, markNotificationsRead } from '../api'
import { useT } from '../i18n/LanguageProvider'
import { historyNote } from '../i18n/history'
import { useRelativeTime } from '../relativeTime'
import StatusChip from './StatusChip'

export default function NotificationBell() {
  const t = useT()
  const relativeTime = useRelativeTime()
  const location = useLocation()
  const wrapper = useRef(null)
  const bell = useRef(null)
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState(null)
  const [unread, setUnread] = useState(0)
  const [error, setError] = useState('')
  const latest = useRef(0)

  const refresh = useCallback(async () => {
    if (document.visibilityState !== 'visible') return
    const id = ++latest.current
    try {
      const data = await getNotifications()
      if (id !== latest.current) return
      setNotifications(data.notifications)
      setUnread(data.unread)
      setError('')
    } catch (err) {
      if (id === latest.current) setError(err.message)
    }
  }, [])

  useEffect(() => {
    setOpen(false)
    refresh()
    const timer = setInterval(refresh, 60000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [location.key, refresh])

  useEffect(() => {
    if (!open) return
    function dismiss(event) {
      if (!wrapper.current.contains(event.target)) setOpen(false)
    }
    function escape(event) {
      if (event.key === 'Escape') {
        setOpen(false)
        bell.current.focus()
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

  async function toggle() {
    setOpen(!open)
    if (open) return
    try {
      const result = await markNotificationsRead()
      // An earlier GET must not bring the badge back after marking everything read.
      latest.current++
      setUnread(result.unread)
      if (!notifications || error) refresh()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div ref={wrapper} className="relative z-50">
      <button type="button" ref={bell} onClick={toggle}
        className="relative grid h-10 w-10 place-items-center rounded-xl hover:bg-white/10 aria-expanded:bg-white/10"
        aria-label={t('Notifications, {count} unread', { count: unread })}
        aria-expanded={open} aria-controls={open ? 'notifications' : undefined}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 9a6 6 0 0 0-12 0c0 6-3 6-3 8h18c0-2-3-2-3-8M10 20a2.5 2.5 0 0 0 4 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute -right-1 -top-0.5 min-w-5 rounded-full bg-coral px-1 text-xs font-bold leading-5 text-night">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <section id="notifications" aria-labelledby="notification-title"
          className="glass absolute right-0 top-full mt-2 max-h-[65dvh] w-[min(22rem,94vw)] overflow-y-auto bg-panel p-3 text-sm shadow-xl">
          <h2 id="notification-title" className="px-2 py-1 text-base font-bold">{t('Notifications')}</h2>
          {error && <p role="alert" className="error-box">{t(error)}</p>}
          {!error && !notifications && <p className="p-2" role="status">{t('Loading…')}</p>}
          {!error && notifications?.length === 0 && <p className="p-2 text-muted">{t('No notifications yet')}</p>}
          <ul className="divide-y divide-edge [overflow-wrap:anywhere]">
            {notifications?.map(({ id, code, title, status, note, at }) => (
              <li key={id}>
                <Link to={'/track/' + code} className="block space-y-2 rounded-lg px-2 py-3 hover:bg-white/5">
                  <h3 className="text-base font-semibold text-white">{title}</h3>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusChip status={status} />
                    <time dateTime={at} className="text-muted">{relativeTime(at)}</time>
                  </div>
                  <p>{historyNote(note, t)}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

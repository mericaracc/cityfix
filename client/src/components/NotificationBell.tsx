import type { Notification } from '../types'
import { errorMessage } from '../errors'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getNotifications, markNotificationsRead } from '../api'
import { useT } from '../i18n/useLanguage'
import { historyNote } from '../i18n/history'
import { useRelativeTime } from '../relativeTime'
import StatusChip from './StatusChip'
import { NotificationsSkeleton } from './Skeleton'
import usePanel from './usePanel'

export default function NotificationBell() {
  const t = useT()
  const relativeTime = useRelativeTime()
  const { wrapper, trigger, open, setOpen, path } = usePanel()
  const [notifications, setNotifications] = useState<Notification[] | null>(null)
  const [unread, setUnread] = useState(0)
  const [error, setError] = useState('')
  const [request, setRequest] = useState<number | null>(null)

  function refresh() {
    if (document.visibilityState === 'visible') setRequest(id => (id ?? 0) + 1)
  }

  useEffect(() => {
    refresh()
    const timer = setInterval(refresh, 60000)
    return () => clearInterval(timer)
  }, [path])

  useEffect(() => {
    if (request === null) return
    let active = true
    getNotifications().then(data => {
      if (!active) return
      setNotifications(data.notifications)
      setUnread(data.unread)
      setError('')
    }).catch((err: unknown) => {
      if (active) setError(errorMessage(err))
    })
    return () => { active = false }
  }, [request])

  async function toggle() {
    setOpen(!open)
    if (open) return
    try {
      const result = await markNotificationsRead()
      setUnread(result.unread)
      // Cancel an older check so it cannot put the badge back.
      if (!notifications || error) refresh()
      else setRequest(null)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <div ref={wrapper}>
      <button type="button" ref={trigger} onClick={toggle}
        className="header-button relative"
        aria-label={t('Notifications, {count} unread', { count: unread })}
        aria-expanded={open} aria-controls={open ? 'notifications' : undefined}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 9a6 6 0 0 0-12 0c0 6-3 6-3 8h18c0-2-3-2-3-8M10 20a2.5 2.5 0 0 0 4 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute -right-1 -top-0.5 min-w-5 rounded-full bg-coral px-1 text-xs font-bold leading-5 text-on-accent">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <section id="notifications" aria-labelledby="notification-title"
          className="glass header-panel">
          <h2 id="notification-title" className="px-2 py-1 text-base font-bold">{t('Notifications')}</h2>
          {error && <p role="alert" className="error-box">{t(error)}</p>}
          {!error && !notifications && <NotificationsSkeleton label={t('Loading…')} />}
          {!error && notifications?.length === 0 && <p className="p-2 text-muted">{t('No notifications yet')}</p>}
          <ul className="divide-y divide-edge [overflow-wrap:anywhere]">
            {notifications?.map(({ id, code, title, status, note, at }) => (
              <li key={id}>
                <Link to={'/track/' + code} className="block space-y-2 rounded-lg px-2 py-3 hover:bg-strong/5">
                  <h3 className="text-base font-semibold text-strong">{title}</h3>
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

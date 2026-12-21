import LineIcon from './LineIcon'
import { statuses } from '../statuses'
import type { Notification } from '../types'
import { errorMessage } from '../errors'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { getPublicAlerts, getNotifications, markNotificationsRead } from '../api'
import { useT } from '../i18n/useLanguage'
import { historyNote } from '../i18n/history'
import { useRelativeTime } from '../relativeTime'
import StatusChip from './StatusChip'
import { NotificationsSkeleton } from './Skeleton'
import usePanel from './usePanel'
import styles from './NotificationBell.module.css'

const readKey = 'cityfix.publicAlerts.read'
function readIds(): string[] {
  try {
    const ids = JSON.parse(localStorage.getItem(readKey) ?? '[]')
    return Array.isArray(ids) ? ids : []
  } catch {
    return []
  }
}

export default function NotificationBell({ guest = false }: { guest?: boolean }) {
  const seen = useRef<string[]>([])

  const t = useT()
  const relativeTime = useRelativeTime()
  const { wrapper, trigger, open, setOpen, path } = usePanel()
  const [notifications, setNotifications] = useState<Notification[] | null>(null)
  // Keep new items highlighted for this visit even after the server marks them read.
  const [highlighted, setHighlighted] = useState<string[]>([])
  const [unread, setUnread] = useState(0)
  const [error, setError] = useState('')
  const [request, setRequest] = useState(0)

  function refresh() {
    if (document.visibilityState === 'visible') setRequest(id => id + 1)
  }

  useEffect(() => {
    const timer = setInterval(refresh, 60000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    let active = true
    async function fetchInbox() {
      if (!guest) return getNotifications()
      const alerts = await getPublicAlerts()
      const previous = new Set([...readIds(), ...seen.current])
      const notifications = alerts.map(item => ({ ...item, read: previous.has(item.id) }))
      if (active && open) {
        seen.current = alerts.map(item => item.id)
        try { localStorage.setItem(readKey, JSON.stringify(seen.current)) } catch { /* Session only. */ }
      }
      return { notifications, unread: open ? 0 : notifications.filter(item => !item.read).length }
    }
    fetchInbox().then(data => {
      if (!active) return
      if (open) {
        const added = data.notifications.filter(item => !item.read).map(item => item.id)
        if (added.length) setHighlighted(ids => [...new Set([...ids, ...added])])
      }
      setNotifications(data.notifications)
      setUnread(data.unread)
      setError('')
    }).catch((err: unknown) => {
      if (active) setError(errorMessage(err))
    })
    return () => { active = false }
  }, [request, guest, open, path])

  async function toggle() {
    if (!open) setHighlighted(unread ? notifications?.filter(item => !item.read).map(item => item.id) ?? [] : [])
    setOpen(!open)
    if (open || guest) return
    try {
      const result = await markNotificationsRead()
      setUnread(result.unread)
      // Include alerts delivered since the last background check.
      refresh()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <div ref={wrapper}>
      <button type="button" ref={trigger} onClick={toggle}
        className={`icon-button ${styles.trigger}`}
        aria-label={t('Notifications, {count} unread', { count: unread })}
        aria-expanded={open} aria-controls={open ? 'notifications' : undefined}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 9a6 6 0 0 0-12 0c0 6-3 6-3 8h18c0-2-3-2-3-8M10 20a2.5 2.5 0 0 0 4 0" />
        </svg>
        {unread > 0 && (
          <span className={styles.badge}>
            {unread}
          </span>
        )}
      </button>
      {open && (
        <section id="notifications" aria-labelledby="notification-title"
          className="glass">
          <h2 id="notification-title" className={styles.title}>{t('Notifications')}</h2>
          {error && <p role="alert" className="error-box">{t(error)}</p>}
          {!error && !notifications && <NotificationsSkeleton label={t('Loading…')} />}
          {!error && notifications?.length === 0 && <p className={styles.empty}>{t('No notifications yet')}</p>}
          <ul className={styles.notifications}>
            {notifications?.map(({ id, code, title, status, note, at }) => (
              <li key={id} data-new={highlighted.includes(id)}>
                <span className={styles.symbol} data-tone={status === 'alert' ? 'amber' : statuses[status].tone}>
                  <LineIcon name={status === 'in_progress' ? 'inProgress' : status} />
                </span>
                {highlighted.includes(id) && <span className="visually-hidden">{t('New notification')}</span>}
                {status === 'alert' ? (
                  <div className={styles.notification}>
                    <div className={styles.meta}>
                      <strong className="status-chip" data-tone="amber">{t('Alert')}</strong>
                      <time dateTime={at} className={styles.time}>{relativeTime(at)}</time>
                    </div>
                    <p style={{ whiteSpace: 'pre-wrap' }}>{note}</p>
                  </div>
                ) : <Link to={'/track/' + code} className={styles.notification}>
                  <h3 className={styles.subject}>{title}</h3>
                  <div className={styles.meta}>
                    <StatusChip status={status} />
                    <time dateTime={at} className={styles.time}>{relativeTime(at)}</time>
                  </div>
                  <p>{historyNote(note, t)}</p>
                </Link>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

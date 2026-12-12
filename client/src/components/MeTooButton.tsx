import type { PublicReport, Support } from '../types'
import { errorMessage } from '../errors'
import { useT } from '../i18n/useLanguage'
import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { setSupport } from '../api'
import { useAuth } from '../auth/AuthContext'
import { useToast } from './useToast'

const style = 'inline-flex items-center gap-2 rounded-lg border border-muted/70 px-2.5 py-1 text-sm font-semibold enabled:hover:bg-strong/10 aria-pressed:bg-cyan aria-pressed:text-on-accent enabled:aria-pressed:hover:bg-cyan-hover'

type MeTooButtonProps = {
  report: PublicReport
  onSupportChange?: (code: string, support: Support) => void
}

export default function MeTooButton({ report, onSupportChange }: MeTooButtonProps) {
  const t = useT()
  const showToast = useToast()
  const { user, loading } = useAuth()
  const { pathname } = useLocation()
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [change, setChange] = useState<Support | null>(null)

  if (loading || user?.role === 'admin') return null
  if (!user) {
    return (
      <Link to={'/signin?next=' + encodeURIComponent(pathname)} className={style + ' hover:bg-strong/10'}>
        {t('Me too')} <span>+{report.supporters}</span>
        <span className="sr-only">{t('Sign in to support {title}', { title: report.title })}</span>
      </Link>
    )
  }

  const own = report.isMine === true
  const { supporters, supportedByMe = false } = change || report

  async function toggle() {
    setSending(true)
    setError('')
    // Show the new count immediately, keeping the previous state for rollback.
    setChange({
      supporters: supporters + (supportedByMe ? -1 : 1),
      supportedByMe: !supportedByMe,
    })
    try {
      const result = await setSupport(report.code, !supportedByMe)
      setChange(onSupportChange ? null : result)
      onSupportChange?.(report.code, result)
      showToast(result.supportedByMe ? t('Support added') : t('Support removed'))
    } catch (err) {
      setChange(change)
      setError(errorMessage(err))
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <button type="button" className={style} disabled={own || sending}
        aria-pressed={supportedByMe} onClick={toggle}>
        {own ? t('Your report') : t('Me too')} <span>+{supporters}</span>
        <span className="sr-only">{t('on {title}', { title: report.title })}</span>
      </button>
      {error && <p className="error-box w-full" role="alert">{t(error)}</p>}
    </>
  )
}

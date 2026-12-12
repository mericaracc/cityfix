import type { PublicReport } from '../types'
import { errorMessage } from '../errors'
import { useState } from 'react'
import { Link } from 'react-router'
import { markStillBroken } from '../api'
import { useAuth } from '../auth/AuthContext'
import { useT } from '../i18n/useLanguage'

type StillBrokenProps = { report: PublicReport; onUpdate: (report: PublicReport) => void }

export default function StillBroken({ report, onUpdate }: StillBrokenProps) {
  const t = useT()
  const { user, loading } = useAuth()
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [reopened, setReopened] = useState(false)

  if (loading || user?.role === 'admin') return null
  if (reopened) {
    return (
      <p role="status" className="text-sm font-semibold text-lime">
        {t('Thanks — we told the city')} <span className="block">{t('Report reopened')}</span>
      </p>
    )
  }
  if (report.status !== 'fixed') return null

  const { stillBroken: count = 0, stillBrokenByMe = false } = report

  async function submit() {
    setSending(true)
    setError('')
    try {
      const data = await markStillBroken(report.code)
      // The server decides when to reopen and returns the updated timeline.
      setReopened(data.report.status === 'open')
      onUpdate(data.report)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="space-y-2 rounded-xl border border-edge bg-night/60 p-4 text-sm">
      <h2 className="text-base font-semibold text-strong">{t('Still broken?')}</h2>
      {user ? (
        <>
          <p className="text-secondary">
            {count === 1 ? t('1 resident says it is still broken') : t('{count} residents say it is still broken', { count })}
          </p>
          <button type="button" onClick={submit} aria-pressed={stillBrokenByMe}
            disabled={sending || stillBrokenByMe}
            className="secondary aria-pressed:border-cyan aria-pressed:bg-cyan/10 aria-pressed:text-cyan-ink">
            {sending ? t('Sending…') : t("It's still broken")}
          </button>
          <p role="status" className="font-semibold text-lime empty:hidden">
            {stillBrokenByMe && t('Thanks — we told the city')}
          </p>
          {error && <p role="alert" className="error-box">{t(error)}</p>}
        </>
      ) : (
        <Link className="text-link inline-block" to={'/signin?next=' + encodeURIComponent('/track/' + report.code)}>
          {t('Sign in to let the city know')}
        </Link>
      )}
    </section>
  )
}

import { useT } from '../i18n/useLanguage'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import styles from './ReportSuccess.module.css'

type ReportSuccessProps = { code: string; hasPhoto: boolean; onReset: () => void }

export default function ReportSuccess({ code, hasPhoto, onReset }: ReportSuccessProps) {
  const t = useT()
  // Move focus to the confirmation after the form disappears.
  const heading = useRef<HTMLHeadingElement>(null)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    heading.current?.focus()
  }, [])

  async function copyCode() {
    setError('')
    setCopied(false)
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
    } catch {
      setError('Could not copy automatically. Select the tracking code and copy it manually.')
    }
  }

  return (
    <section className="page-panel">
      <h1 ref={heading} tabIndex={-1}>{t('Report received')}</h1>
      {hasPhoto && <p>{t('Your photo will be public after a staff member checks it.')}</p>}
      <p>{t('Save your tracking code to check for updates.')}</p>
      <div className={styles.code}>
        <strong>{code}</strong>
        <button type="button" className="secondary" onClick={copyCode}>
          <span role="status">{copied ? t('Copied') : t('Copy')}</span>
        </button>
      </div>
      {error && <p className="error-box" role="alert">{t(error)}</p>}
      <div className={styles.actions}>
        <Link className="primary" to={'/track/' + code}>{t('Track this report')}</Link>
        <Link to="/report" onClick={onReset}>{t('Report another')}</Link>
      </div>
    </section>
  )
}

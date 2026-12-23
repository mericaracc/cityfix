import styles from './DeleteOwnReport.module.css'
import { useId, useRef, useState } from 'react'
import { deleteOwnReport } from '../api'
import { errorMessage } from '../errors'
import { useT } from '../i18n/useLanguage'
import { useToast } from './useToast'

export default function DeleteOwnReport({ code, onDeleted }: { code: string; onDeleted: () => void }) {
  const t = useT()
  const toast = useToast()
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function remove() {
    dialog.current?.close()
    setError('')
    setBusy(true)
    try {
      await deleteOwnReport(code)
      toast(t('Report {code} deleted', { code }))
      onDeleted()
    } catch (err) {
      setError(t(errorMessage(err)))
      setBusy(false)
    }
  }
  return <div>
    <button className="secondary" type="button" onClick={() => dialog.current?.showModal()} disabled={busy} aria-haspopup="dialog">{t('Delete')}
      <span className="visually-hidden"> {code}</span>
    </button>
    <dialog ref={dialog} aria-labelledby={titleId} className={styles.dialog}>
      <strong>{code}</strong>
      <h2 id={titleId}>{t('Delete this report? This cannot be undone.')}</h2>
      <div>
        <button type="button" className="secondary" onClick={() => dialog.current?.close()}>{t('Cancel')}</button>
        <button type="button" className="primary" onClick={remove}>{t('Delete')}</button>
      </div>
    </dialog>
    {error && <p role="alert" className="error-box">{error}</p>}
  </div>
}

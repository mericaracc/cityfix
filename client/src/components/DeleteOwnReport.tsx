import { useState } from 'react'
import { deleteOwnReport } from '../api'
import { errorMessage } from '../errors'
import { useT } from '../i18n/useLanguage'
import { useToast } from './useToast'

export default function DeleteOwnReport({ code, onDeleted }: { code: string; onDeleted: () => void }) {
  const t = useT()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function remove() {
    if (!window.confirm(code + ' — ' + t('Delete this report? This cannot be undone.'))) return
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
    <button className="secondary" type="button" onClick={remove} disabled={busy}>{t('Delete')}
      <span className="visually-hidden"> {code}</span>
    </button>
    {error && <p role="alert" className="error-box">{error}</p>}
  </div>
}

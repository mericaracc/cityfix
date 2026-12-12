import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAdminReports, reviewPhoto } from '../../api'
import { useT } from '../../i18n/LanguageProvider'
import useFetch from '../../useFetch'

// Queue filters must never hide a photo waiting for review.
async function getPendingPhotos() {
  const { reports } = await getAdminReports()
  return reports.filter((report) => report.photo && report.photoStatus === 'pending')
}

export default function PhotoReview({ count, onUpdated }) {
  const t = useT()
  const { data: photos, setData: setPhotos, error, loading } = useFetch(
    count > 0 ? getPendingPhotos : null, [count],
  )
  const [confirming, setConfirming] = useState(null)
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState(null)
  const [message, setMessage] = useState('')
  const focusTarget = useRef(null)

  // Wait for the new buttons to be mounted and enabled.
  useEffect(() => {
    if (!focusTarget.current) return
    // After the last photo, the queue is the next visible section.
    const target = document.getElementById(focusTarget.current)
      ?? document.getElementById('photos-title')
      ?? document.getElementById('queue-title')
    target?.focus()
    focusTarget.current = null
  }, [confirming, saving])

  function confirmRemoval(code, open) {
    setFailure(null)
    setMessage('')
    focusTarget.current = (open ? 'cancel-' : 'remove-') + code
    setConfirming(open ? code : null)
  }

  async function review(code, action) {
    setSaving(true)
    setMessage('')
    setFailure(null)
    try {
      const { report } = await reviewPhoto(code, action)
      const index = photos.findIndex((item) => item.code === code)
      const next = photos[index + 1]
      focusTarget.current = next ? 'approve-' + next.code : 'photos-title'
      setPhotos((current) => current?.filter((item) => item.code !== code) ?? null)
      setConfirming(null)
      setMessage(action === 'approve' ? 'Photo approved' : 'Photo removed')
      onUpdated(report)
    } catch (err) {
      setFailure({ code, message: err.message })
      focusTarget.current = (action === 'approve' ? 'approve-' : 'confirm-') + code
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <p role="status" aria-live="polite" className="text-sm font-semibold text-lime">
        {message && <span className="mt-4 block">{t(message)}</span>}
      </p>
      {count > 0 && photos?.length !== 0 && (
        <section className="mt-8 space-y-4" aria-labelledby="photos-title">
          <h2 className="section-title" id="photos-title" tabIndex={-1}>
            {t('Photos to review ({count})', { count: photos?.length ?? count })}
          </h2>
          {error && <p role="alert" className="error-box">{t(error)}</p>}
          {loading && <p role="status">{t('Loading reports…')}</p>}
          <ul className="space-y-3">
            {photos?.map(({ code, photo, title, neighborhood }) => (
              <li key={code} className="glass grid items-center gap-4 p-4 sm:grid-cols-[14rem_minmax(0,1fr)] sm:p-5">
                <img src={photo} alt={title} loading="lazy"
                  className="max-h-48 w-full rounded-xl border border-edge bg-night object-contain" />
                <div className="space-y-3 [overflow-wrap:anywhere]">
                  <div className="space-y-1">
                    <Link to={'/track/' + code} className="text-link text-sm tracking-wide">{code}</Link>
                    <h3 className="font-semibold text-white">{title}</h3>
                    <p className="text-sm text-slate-300">{neighborhood}</p>
                  </div>
                  {confirming === code ? (
                    <div className="space-y-2">
                      <p id={'question-' + code} className="text-sm">{t('Remove this photo? The resident will be told.')}</p>
                      <div className="flex flex-wrap gap-2">
                        <button type="button" id={'confirm-' + code} className="primary" disabled={saving}
                          aria-describedby={'question-' + code} onClick={() => review(code, 'remove')}>
                          {t('Confirm')}
                        </button>
                        <button type="button" id={'cancel-' + code} className="secondary" disabled={saving}
                          aria-describedby={'question-' + code} onClick={() => confirmRemoval(code, false)}>
                          {t('Cancel')}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <button type="button" id={'approve-' + code} className="primary" disabled={saving}
                        onClick={() => review(code, 'approve')}>
                        {t('Approve')}<span className="sr-only"> {code}</span>
                      </button>
                      <button type="button" id={'remove-' + code} className="secondary" disabled={saving}
                        onClick={() => confirmRemoval(code, true)}>
                        {t('Remove')}<span className="sr-only"> {code}</span>
                      </button>
                    </div>
                  )}
                  {failure?.code === code && <p role="alert" className="error-box">{t(failure.message)}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

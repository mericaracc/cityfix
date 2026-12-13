import type { PhotoAction, PublicReport } from '../../types'
import { errorMessage } from '../../errors'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { getAdminReports, reviewPhoto } from '../../api'
import { useT } from '../../i18n/useLanguage'
import useFetch from '../../useFetch'
import { useToast } from '../useToast'
import { PhotoSkeleton } from '../Skeleton'
import styles from './PhotoReview.module.css'

// Queue filters must never hide a photo waiting for review.
async function getPendingPhotos() {
  const { reports } = await getAdminReports()
  return reports.filter((report) => report.photo && report.photoStatus === 'pending')
}

type PhotoReviewProps = { count: number; onUpdated: (report: PublicReport) => void }

export default function PhotoReview({ count, onUpdated }: PhotoReviewProps) {
  const t = useT()
  const showToast = useToast()
  const { data: photos, setData: setPhotos, error, loading } = useFetch(
    count > 0 ? getPendingPhotos : null, [count],
  )
  const [confirming, setConfirming] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState<{ code: string; message: string } | null>(null)
  const focusTarget = useRef<string | null>(null)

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

  function confirmRemoval(code: string, open: boolean) {
    setFailure(null)
    focusTarget.current = (open ? 'cancel-' : 'remove-') + code
    setConfirming(open ? code : null)
  }

  async function review(code: string, action: PhotoAction) {
    if (!photos) return
    setSaving(true)
    setFailure(null)
    try {
      const { report } = await reviewPhoto(code, action)
      const index = photos.findIndex((item) => item.code === code)
      const next = photos[index + 1]
      focusTarget.current = next ? 'approve-' + next.code : 'photos-title'
      setPhotos((current) => current?.filter((item) => item.code !== code) ?? null)
      setConfirming(null)
      showToast(action === 'approve' ? t('Photo approved') : t('Photo removed'))
      onUpdated(report)
    } catch (err) {
      setFailure({ code, message: errorMessage(err) })
      focusTarget.current = (action === 'approve' ? 'approve-' : 'confirm-') + code
    } finally {
      setSaving(false)
    }
  }

  if (!count || photos?.length === 0) return null

  return (
    <section className={styles.review} aria-labelledby="photos-title">
      <h2 className="section-title" id="photos-title" tabIndex={-1}>
        {t('Photos to review ({count})', { count: photos?.length ?? count })}
      </h2>
      {error && <p role="alert" className="error-box">{t(error)}</p>}
      {loading && <PhotoSkeleton count={count} label={t('Loading reports…')} />}
      <ul className={styles.list}>
        {photos?.map(({ code, photo, title, neighborhood }) => (
          <li key={code} className={`glass ${styles.item}`}>
            <img src={photo ?? undefined} alt={title} loading="lazy"
              className={styles.photo} />
            <div className={styles.details}>
              <div className={styles.info}>
                <Link to={'/track/' + code} className="text-link">{code}</Link>
                <h3>{title}</h3>
                <p>{neighborhood}</p>
              </div>
              {confirming === code ? (
                <div className={styles.confirmation}>
                  <p id={'question-' + code}>{t('Remove this photo? The resident will be told.')}</p>
                  <div className={styles.actions}>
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
                <div className={styles.actions}>
                  <button type="button" id={'approve-' + code} className="primary" disabled={saving}
                    onClick={() => review(code, 'approve')}>
                    {t('Approve')}<span className="visually-hidden"> {code}</span>
                  </button>
                  <button type="button" id={'remove-' + code} className="secondary" disabled={saving}
                    onClick={() => confirmRemoval(code, true)}>
                    {t('Remove')}<span className="visually-hidden"> {code}</span>
                  </button>
                </div>
              )}
              {failure?.code === code && <p role="alert" className="error-box">{t(failure.message)}</p>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

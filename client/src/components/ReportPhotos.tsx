import { useState } from 'react'
import type { PublicReport } from '../types'
import { useT } from '../i18n/useLanguage'
import styles from './ReportPhotos.module.css'

type PhotoProps = { src: string; alt: string; caption?: string }

function Photo({ src, alt, caption }: PhotoProps) {
  return (
    <figure>
      {caption && <figcaption className={styles.caption}>{caption}</figcaption>}
      <img src={src} alt={alt} loading="lazy" width="640" height="480" className={styles.photo} />
    </figure>
  )
}

type ReportPhotosProps = { report: PublicReport }

// The resident's photo is "Before". Staff add the "After" photo when they mark the report fixed.
export default function ReportPhotos({ report }: ReportPhotosProps) {
  const t = useT()
  const [split, setSplit] = useState(50)
  const { photo, title } = report
  // A reopened report can still have an after photo on the server.
  const afterPhoto = report.status === 'fixed' ? report.afterPhoto : null
  const missing = report.status === 'fixed' && !afterPhoto
  if (!photo && !afterPhoto && !missing) return null
  const alt = t('Photo of: {title}', { title })

  return (
    <div>
      {photo && afterPhoto ? (
        <div className={styles.compare}>
          <div className={styles.labels}><span>{t('Before')}</span><span>{t('After')}</span></div>
          <div className={styles.frame}>
            <img className={styles.photo} src={afterPhoto} alt={t('After') + ' · ' + title} />
            <img className={styles.photo} src={photo} alt={t('Before') + ' · ' + title}
              style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }} />
            <span style={{ left: split + '%' }} />
          </div>
          <input type="range" min="0" max="100" value={split} aria-label={t('Compare repair photos')}
            onChange={event => setSplit(Number(event.target.value))} />
        </div>
      ) : photo ? <Photo src={photo} alt={alt} /> : afterPhoto && <Photo src={afterPhoto} alt={alt} caption={t('After')} />}
      {missing && <p>{t('No repair photo provided')}</p>}
      {photo && report.isMine && report.photoStatus === 'pending' && (
        <p className={styles.pending}>
          {t('Waiting for review — only you and the city staff can see this photo.')}
        </p>
      )}
    </div>
  )
}

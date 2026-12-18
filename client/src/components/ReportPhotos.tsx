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
  const { photo, title } = report
  // A reopened report can still have an after photo on the server.
  const afterPhoto = report.status === 'fixed' ? report.afterPhoto : null
  if (!photo && !afterPhoto) return null
  const alt = t('Photo of: {title}', { title })

  return (
    <div>
      <div className={photo && afterPhoto ? styles.pair : undefined}>
        {photo && <Photo src={photo} alt={alt} caption={afterPhoto ? t('Before') : undefined} />}
        {afterPhoto && <Photo src={afterPhoto} alt={alt} caption={t('After')} />}
      </div>
      {photo && report.isMine && report.photoStatus === 'pending' && (
        <p className={styles.pending}>
          {t('Waiting for review — only you and the city staff can see this photo.')}
        </p>
      )}
    </div>
  )
}

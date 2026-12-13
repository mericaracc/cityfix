import type { PublicReport } from '../types'
import { useState } from 'react'
import { useT } from '../i18n/useLanguage'
import styles from './ReportPhotos.module.css'

type PhotoComparisonProps = { photo: string; afterPhoto: string }

function PhotoComparison({ photo, afterPhoto }: PhotoComparisonProps) {
  const t = useT()
  const [position, setPosition] = useState(50)
  const divider = { left: `${position}%` }
  // The after photo occupies the part to the right of the handle.
  const afterPercent = 100 - position

  return (
    <figure>
      <div className={styles.comparison}>
        <img src={photo} alt={t('Before')} />
        <img src={afterPhoto} alt={t('After')}
          style={{ clipPath: `inset(0 0 0 ${position}%)` }} />
        <input
          type="range" min="0" max="100" value={position}
          onChange={event => setPosition(event.target.valueAsNumber)}
          aria-label={t('Compare before and after photos')}
          aria-valuetext={t('{n} % after', { n: afterPercent })}
          className={styles.slider}
        />
        <span aria-hidden="true" style={divider}
          className={styles.divider} />
        <span aria-hidden="true" style={divider}
          className={styles.handle}>
          ↔
        </span>
        <div aria-hidden="true" className={styles.labels}>
          <span>{t('Before')}</span>
          <span>{t('After')}</span>
        </div>
      </div>
      <figcaption className={styles.links}>
        <a className="text-link" href={photo} target="_blank" rel="noopener noreferrer">{t('Open before photo')}</a>
        <a className="text-link" href={afterPhoto} target="_blank" rel="noopener noreferrer">{t('Open after photo')}</a>
      </figcaption>
    </figure>
  )
}

type ReportPhotosProps = { report: PublicReport }

export default function ReportPhotos({ report }: ReportPhotosProps) {
  const t = useT()
  const { photo, title } = report
  // A reopened report can still have an after photo on the server.
  const afterPhoto = report.status === 'fixed' ? report.afterPhoto : null
  const singlePhoto = photo ?? afterPhoto
  if (!singlePhoto) return null

  return (
    <div>
      {photo && afterPhoto ? (
        <PhotoComparison photo={photo} afterPhoto={afterPhoto} />
      ) : (
        <figure>
          {afterPhoto && <figcaption className={styles.caption}>{t('After')}</figcaption>}
          <img
            src={singlePhoto}
            alt={t('Photo of: {title}', { title })}
            loading="lazy"
            width="640"
            height="480"
            className={styles.photo}
          />
        </figure>
      )}
      {photo && report.isMine && report.photoStatus === 'pending' && (
        <p className={styles.pending}>
          {t('Waiting for review — only you and the city staff can see this photo.')}
        </p>
      )}
    </div>
  )
}

import type { PublicReport } from '../types'
import { useState } from 'react'
import { useT } from '../i18n/useLanguage'

type PhotoComparisonProps = { photo: string; afterPhoto: string }

function PhotoComparison({ photo, afterPhoto }: PhotoComparisonProps) {
  const t = useT()
  const [position, setPosition] = useState(50)
  const divider = { left: `${position}%` }
  // The after photo occupies the part to the right of the handle.
  const afterPercent = 100 - position

  return (
    <figure>
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-edge bg-night">
        <img src={photo} alt={t('Before')} className="absolute inset-0 h-full w-full object-cover" />
        <img src={afterPhoto} alt={t('After')} className="absolute inset-0 h-full w-full object-cover"
          style={{ clipPath: `inset(0 0 0 ${position}%)` }} />
        <input
          type="range" min="0" max="100" value={position}
          onChange={event => setPosition(event.target.valueAsNumber)}
          aria-label={t('Compare before and after photos')}
          aria-valuetext={t('{n} % after', { n: afterPercent })}
          className="peer absolute inset-0 z-10 h-full w-full cursor-ew-resize touch-pan-y opacity-0"
        />
        <span aria-hidden="true" style={divider}
          className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-strong shadow-[0_0_4px_#000]" />
        <span aria-hidden="true" style={divider}
          className="absolute top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full
            border-2 border-strong bg-night text-xl font-bold text-strong peer-focus-visible:outline peer-focus-visible:outline-4 peer-focus-visible:outline-coral">
          ↔
        </span>
        <div aria-hidden="true" className="absolute inset-x-2 top-2 flex justify-between text-sm font-semibold text-strong">
          <span className="rounded-lg bg-night px-2 py-1">{t('Before')}</span>
          <span className="rounded-lg bg-night px-2 py-1">{t('After')}</span>
        </div>
      </div>
      <figcaption className="mt-2 flex flex-wrap justify-between gap-x-3 text-sm">
        <a className="text-link py-2" href={photo} target="_blank" rel="noopener noreferrer">{t('Open before photo')}</a>
        <a className="text-link py-2" href={afterPhoto} target="_blank" rel="noopener noreferrer">{t('Open after photo')}</a>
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
          {afterPhoto && <figcaption className="mb-1.5 text-sm font-semibold">{t('After')}</figcaption>}
          <img
            src={singlePhoto}
            alt={t('Photo of: {title}', { title })}
            loading="lazy"
            width="640"
            height="480"
            className="aspect-[4/3] w-full rounded-xl border border-edge bg-night object-contain"
          />
        </figure>
      )}
      {photo && report.isMine && report.photoStatus === 'pending' && (
        <p className="mt-1.5 text-sm text-muted">
          {t('Waiting for review — only you and the city staff can see this photo.')}
        </p>
      )}
    </div>
  )
}

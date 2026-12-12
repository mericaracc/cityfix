import { useT } from '../i18n/LanguageProvider'

function ReportPhoto({ src, title, caption, pending }) {
  const t = useT()
  return (
    <figure>
      {caption && <figcaption className="mb-1.5 text-sm font-semibold">{caption}</figcaption>}
      <img
        src={src}
        alt={t('Photo of: {title}', { title })}
        loading="lazy"
        width="640"
        height="480"
        className="aspect-[4/3] w-full rounded-xl border border-edge bg-night object-contain"
      />
      {pending && (
        <p className="mt-1.5 text-sm text-muted">
          {t('Waiting for review — only you and the city staff can see this photo.')}
        </p>
      )}
    </figure>
  )
}

export default function ReportPhotos({ report }) {
  const t = useT()
  const { photo, title } = report
  // A reopened report can still have an after photo on the server.
  const afterPhoto = report.status === 'fixed' && report.afterPhoto
  if (!photo && !afterPhoto) return null

  return (
    <div className={photo && afterPhoto ? 'grid gap-3 sm:grid-cols-2' : ''}>
      {photo && (
        <ReportPhoto src={photo} title={title} caption={afterPhoto && t('Before')}
          pending={report.isMine && report.photoStatus === 'pending'} />
      )}
      {afterPhoto && <ReportPhoto src={afterPhoto} title={title} caption={t('After')} />}
    </div>
  )
}

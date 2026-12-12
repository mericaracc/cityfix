import { useT } from '../i18n/useLanguage'
import { Link } from 'react-router'

export default function NotFoundPage() {
  const t = useT()
  return (
    <section className="page-panel">
      <h1>{t('Page not found')}</h1>
      <Link to="/">{t('Back to the Sarajevo map')}</Link>
    </section>
  )
}

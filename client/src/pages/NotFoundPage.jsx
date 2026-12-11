import { useT } from '../i18n/LanguageProvider'
import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  const t = useT()
  return (
    <section className="page-panel">
      <h1>{t('Page not found')}</h1>
      <Link to="/">{t('Back to the Sarajevo map')}</Link>
    </section>
  )
}

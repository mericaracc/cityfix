import { useT } from '../i18n/LanguageProvider'
import { Link } from 'react-router-dom'
import AuthForm from '../components/AuthForm'

export default function AdminSignInPage() {
  const t = useT()
  return (
    <section className="page-panel border-t-4 border-t-cyan">
      <p className="inline-block rounded-lg border border-cyan/60 bg-cyan/10 px-2.5 py-0.5 text-[0.9375rem] font-semibold text-cyan-ink">
        {t('Staff portal')}
      </p>
      <h1>{t('Admin sign in')}</h1>
      <AuthForm portal="admin" />
      <Link className="inline-block" to="/signin">{t('Resident sign in')}</Link>
    </section>
  )
}

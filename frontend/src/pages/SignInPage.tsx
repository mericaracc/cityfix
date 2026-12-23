import { Link, useLocation } from 'react-router'
import { useT } from '../i18n/useLanguage'
import AuthForm from '../components/AuthForm'

export default function SignInPage() {
  const t = useT()
  const { search } = useLocation()
  return (
    <section className="page-panel">
      <h1>{t('Resident sign in')}</h1>
      <AuthForm />
      <p>{t('New to CityFix?')} <Link to={'/register' + search}>{t('Create an account')}</Link></p>
      <Link to="/admin/signin">{t('Staff portal')}</Link>
    </section>
  )
}

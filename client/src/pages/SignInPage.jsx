import { Link } from 'react-router-dom'
import { useT } from '../i18n/LanguageProvider'
import AuthForm from '../components/AuthForm'

export default function SignInPage() {
  const t = useT()
  return (
    <section className="page-panel">
      <h1>{t('Resident sign in')}</h1>
      <AuthForm />
      <p>{t('New to CityFix?')} <Link to="/register">{t('Create an account')}</Link></p>
      <Link className="inline-block" to="/admin/signin">{t('Staff portal')}</Link>
    </section>
  )
}

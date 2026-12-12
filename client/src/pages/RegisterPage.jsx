import { useT } from '../i18n/LanguageProvider'
import { Link } from 'react-router-dom'
import AuthForm from '../components/AuthForm'

export default function RegisterPage() {
  const t = useT()
  return (
    <section className="page-panel">
      <h1>{t('Create a resident account')}</h1>
      <AuthForm registering />
      <p>{t('Already registered?')} <Link to="/signin">{t('Sign in')}</Link></p>
    </section>
  )
}

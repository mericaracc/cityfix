import { useT } from '../i18n/useLanguage'
import { Link } from 'react-router'
import AuthForm from '../components/AuthForm'
import styles from './AdminSignInPage.module.css'

export default function AdminSignInPage() {
  const t = useT()
  return (
    <section className={`page-panel ${styles.portal}`}>
      <p className={styles.badge}>
        {t('Staff portal')}
      </p>
      <h1>{t('Admin sign in')}</h1>
      <AuthForm portal="admin" />
      <Link to="/signin">{t('Resident sign in')}</Link>
    </section>
  )
}

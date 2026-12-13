import { useLanguage } from '../i18n/useLanguage'
import { Link, NavLink } from 'react-router'
import DisplaySettings from './DisplaySettings'
import SignOutButton from './SignOutButton'
import NotificationBell from './NotificationBell'
import { useAuth } from '../auth/AuthContext'
import styles from './NavBar.module.css'

function Logo() {
  return (
    <Link to="/" className={styles.logo}>
      <svg width="26" height="30" viewBox="0 0 32 36" className={styles.mark} aria-hidden="true">
        <path fillRule="evenodd" d="M16 1a15 15 0 0 1 6 28H10A15 15 0 0 1 16 1Zm0 7a7.5 7.5 0 1 0 0 15 7.5 7.5 0 1 0 0-15Z" />
        <path d="M9 31h14l-3 3h-8Z" />
      </svg>
      CityFix
    </Link>
  )
}

function LanguageSwitch() {
  const { language, setLanguage, t } = useLanguage()
  return (
    <div className={styles.languages} role="group" aria-label={t('Language')}>
      {/* The spoken name starts with the visible "EN", so voice control users can say it. */}
      <button type="button" lang="en" className={styles.language}
        aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>
        EN<span className="visually-hidden"> (English)</span>
      </button>
      <span className={styles.separator} aria-hidden="true">|</span>
      <button type="button" lang="bs" className={styles.language}
        aria-pressed={language === 'bs'} onClick={() => setLanguage('bs')}>
        BS<span className="visually-hidden"> (Bosanski)</span>
      </button>
    </div>
  )
}

export default function NavBar() {
  const { language, t } = useLanguage()
  const { user, loading } = useAuth()
  const accountPath = user?.role === 'admin' ? '/admin' : '/account'
  const guest = loading
    ? <span role="status" className={styles.loading}>{t('Loading…')}</span>
    : <Link className={styles.signIn} to="/signin">{t('Sign in')}</Link>

  return (
    <header className={styles.header}>
      <div className={styles.bar}>
        <Logo />
        <nav aria-label={t('Main')} className={styles.navigation}>
          <NavLink to="/" className={styles.link}>{t('Map')}</NavLink>
          <NavLink to="/report" className={styles.link}>{t('Report')}</NavLink>
          <NavLink to="/track" className={styles.link}>{t('Track')}</NavLink>
          <NavLink to="/status" className={styles.link}>{t('City status')}</NavLink>
        </nav>
        <div className={styles.account}>
          {user ? (
            <>
              <Link className={styles.name} to={accountPath}>{user.name}</Link>
              {user.role === 'admin' && <NavLink className={styles.admin} to="/admin">{t('Admin')}</NavLink>}
              <SignOutButton />
            </>
          ) : guest}
          <Link className={`primary ${styles.report}`} to="/report">
            <span aria-hidden="true" className={styles.plus}>+</span>{t('Report a problem')}
          </Link>
        </div>
        {/* Anchor both panels to the end of the row, even when the bell has a button after it.
            From 768px the account buttons share the row, so only they push right and these follow them. */}
        <div className={styles.tools}>
          <LanguageSwitch />
          <DisplaySettings />
          {user && <NotificationBell key={user.id + language} />}
          <div className={styles.mobile}>
            {user ? (
              <Link className="icon-button" to={accountPath} aria-label={t('My account ({name})', { name: user.name })}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21a8 7 0 0 1 16 0" />
                </svg>
              </Link>
            ) : guest}
          </div>
        </div>
      </div>
    </header>
  )
}

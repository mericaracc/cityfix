import { useLanguage } from '../i18n/LanguageProvider'
import { Link, NavLink } from 'react-router-dom'
import DisplaySettings from './DisplaySettings'
import SignOutButton from './SignOutButton'
import NotificationBell from './NotificationBell'
import { useAuth } from '../auth/AuthContext'

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-1 text-lg font-extrabold tracking-tight text-strong sm:gap-2 sm:text-xl">
      <svg width="26" height="30" viewBox="0 0 32 36" className="fill-coral" aria-hidden="true">
        <path fillRule="evenodd" d="M16 1a15 15 0 0 1 6 28H10A15 15 0 0 1 16 1Zm0 7a7.5 7.5 0 1 0 0 15 7.5 7.5 0 1 0 0-15Z" />
        <path d="M9 31h14l-3 3h-8Z" />
      </svg>
      CityFix
    </Link>
  )
}

function LanguageSwitch() {
  const { language, setLanguage, t } = useLanguage()
  const style = 'rounded-lg px-1 py-2 sm:px-2 font-semibold text-muted hover:text-strong aria-pressed:text-coral aria-pressed:underline underline-offset-4'
  return (
    <div className="flex items-center" role="group" aria-label={t('Language')}>
      {/* The spoken name starts with the visible "EN", so voice control users can say it. */}
      <button type="button" lang="en" className={style}
        aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>
        EN<span className="sr-only"> (English)</span>
      </button>
      <span className="text-muted" aria-hidden="true">|</span>
      <button type="button" lang="bs" className={style}
        aria-pressed={language === 'bs'} onClick={() => setLanguage('bs')}>
        BS<span className="sr-only"> (Bosanski)</span>
      </button>
    </div>
  )
}

export default function NavBar() {
  const { language, t } = useLanguage()
  const { user, loading } = useAuth()
  const accountPath = user?.role === 'admin' ? '/admin' : '/account'
  const guest = loading
    ? <span role="status" className="text-muted">{t('Loading…')}</span>
    : <Link className="font-semibold hover:underline" to="/signin">{t('Sign in')}</Link>

  return (
    <header className="border-b border-muted/25 bg-night/90">
      <div className="flex flex-wrap items-center gap-x-1 mx-[3vw] py-2 text-[0.9375rem] sm:gap-x-4 sm:gap-y-2 xl:gap-x-5">
        <Logo />
        <nav aria-label={t('Main')} className="order-last flex w-full flex-wrap items-center justify-between font-semibold text-strong sm:justify-start sm:gap-2 xl:order-none xl:w-auto xl:border-l xl:border-muted/30 xl:pl-4">
          <NavLink to="/" className="nav-item">{t('Map')}</NavLink>
          <NavLink to="/report" className="nav-item">{t('Report')}</NavLink>
          <NavLink to="/track" className="nav-item">{t('Track')}</NavLink>
          <NavLink to="/status" className="nav-item">{t('City status')}</NavLink>
        </nav>
        <div className="order-1 ml-auto hidden w-full min-w-0 flex-wrap items-center justify-end gap-x-3 gap-y-2 font-semibold sm:flex md:order-none md:w-auto">
          {user ? (
            <>
              <Link className="max-w-40 truncate hover:underline" to={accountPath}>{user.name}</Link>
              {user.role === 'admin' && <NavLink className="text-cyan hover:underline" to="/admin">{t('Admin')}</NavLink>}
              <SignOutButton />
            </>
          ) : guest}
          <Link className="primary gap-2" to="/report">
            <span aria-hidden="true" className="text-xl leading-none">+</span>{t('Report a problem')}
          </Link>
        </div>
        {/* Anchor both panels to the end of the row, even when the bell has a button after it.
            From md the account buttons share the row, so only they push right and these follow them. */}
        <div className="relative ml-auto flex items-center gap-1 sm:gap-2 md:ml-0 md:border-l md:border-muted/30 md:pl-3">
          <LanguageSwitch />
          <DisplaySettings />
          {user && <NotificationBell key={user.id + language} />}
          <div className="sm:hidden">
            {user ? (
              <Link className="header-button" to={accountPath} aria-label={t('My account ({name})', { name: user.name })}>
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

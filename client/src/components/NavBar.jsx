import { useLanguage, useT } from '../i18n/LanguageProvider'
import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import NotificationBell from './NotificationBell'
import { useAuth } from '../auth/AuthContext'

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-white">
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
  const style = 'rounded-lg px-2 py-2 font-semibold text-muted hover:text-white aria-pressed:text-coral aria-pressed:underline underline-offset-4'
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
  const t = useT()
  const { user, loading, signOut } = useAuth()
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function handleSignOut() {
    setSending(true)
    setError('')
    try {
      await signOut()
      navigate('/')
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <header className="border-b border-muted/25 bg-night/90">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-[3vw] py-2 text-[0.9375rem] xl:gap-x-5">
        <Logo />
        <nav aria-label={t('Main')} className="order-last flex w-full flex-wrap items-center justify-between gap-1 font-semibold text-white sm:justify-start sm:gap-2 xl:order-none xl:w-auto xl:border-l xl:border-muted/30 xl:pl-4">
          <NavLink to="/" className="nav-item">{t('Map')}</NavLink>
          <NavLink to="/report" className="nav-item">{t('Report')}</NavLink>
          <NavLink to="/track" className="nav-item">{t('Track')}</NavLink>
          <NavLink to="/status" className="nav-item">{t('City status')}</NavLink>
        </nav>
        <div className="order-1 ml-auto flex w-full min-w-0 flex-wrap items-center justify-end gap-x-3 gap-y-2 font-semibold md:order-none md:w-auto">
          {loading ? <span role="status" className="text-muted">{t('Loading…')}</span> : user ? (
            <>
              <Link className="max-w-40 truncate hover:underline" to={user.role === 'admin' ? '/admin' : '/account'}>
                {user.name}
              </Link>
              {user.role === 'admin' && <NavLink className="text-cyan hover:underline" to="/admin">{t('Admin')}</NavLink>}
              <button className="hover:underline" disabled={sending} onClick={handleSignOut}>
                {sending ? t('Signing out…') : t('Sign out')}
              </button>
            </>
          ) : <Link className="hover:underline" to="/signin">{t('Sign in')}</Link>}
          <Link className="primary gap-2" to="/report">
            <span aria-hidden="true" className="text-xl leading-none">+</span>{t('Report a problem')}
          </Link>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <LanguageSwitch />
          {user && <NotificationBell key={user.id} />}
        </div>
      </div>
      {error && <p role="alert" className="error-box">{t(error)}</p>}
    </header>
  )
}

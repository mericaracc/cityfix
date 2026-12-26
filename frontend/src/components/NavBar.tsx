import LineIcon from './LineIcon'
import { useEffect, useState } from 'react'
import { useLanguage } from '../i18n/useLanguage'
import { Link, NavLink } from 'react-router'
import DisplaySettings from './DisplaySettings'
import SignOutButton from './SignOutButton'
import NotificationBell from './NotificationBell'
import { useAuth } from '../auth/AuthContext'
import useWeather from '../useWeather'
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

function HeaderInfo() {
  const { t } = useLanguage()
  const [time, setTime] = useState('')
  const weather = useWeather()
  const { user } = useAuth()
  useEffect(() => {
    const clock = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Sarajevo', timeStyle: 'medium',
    })
    function updateTime() {
      setTime(clock.format(new Date()))
    }

    updateTime()
    const timer = setInterval(updateTime, 1000)

    return () => clearInterval(timer)
  }, [])

  const weatherContent = weather ? (
    <>
      <span><LineIcon name="thermometer" />{t('Sarajevo: {temperature}°C', { temperature: weather.current.temperature })}</span>
      <span><LineIcon name="sun" />{t('Feels like: {temperature}°C', { temperature: weather.current.feelsLike })}</span>
      <span><LineIcon name="rain" />{t('Precipitation: {amount} mm', { amount: weather.current.precipitation })}</span>
      <span><LineIcon name="snow" />{t('Snowfall: {amount} cm', { amount: weather.current.snowfall })}</span>
      <span><LineIcon name="wind" />{t('Wind: {speed} km/h', { speed: weather.current.windSpeed })}</span>
      <span><LineIcon name="drop" />{t('Humidity: {humidity}%', { humidity: weather.current.humidity })}</span>
      <span><LineIcon name="open" />{t(weather.icyRisk ? 'Icy road risk: Possible' : 'Icy road risk: Low')}</span>
    </>
  ) : (
    <span>{t(weather === null ? 'Weather unavailable' : 'Loading Sarajevo weather…')}</span>
  )

  return (
    <>
      <div className={styles.headerInfo}>
        <div className={styles.clock}>
          <span aria-hidden="true">◷</span> Sarajevo {time}
        </div>

        <div className={styles.weatherLine} role="region" tabIndex={0}
          aria-label={t('Weather · Focus or touch to stop scrolling')}
          onPointerDown={event => {
            if (event.pointerType === 'touch') event.currentTarget.focus({ preventScroll: true })
          }}>
          <div className={styles.weatherTrack}>
            <div className={styles.weatherGroup}>
              {weatherContent}
            </div>
            <div className={styles.weatherGroup} aria-hidden="true">
              {weatherContent}
            </div>
          </div>
        </div>
      </div>
      {weather?.icyRisk && (
        <div className={styles.warning} role="status">
          <strong>{t('Possible ice on Sarajevo roads')}</strong>
          {user?.role !== 'admin' && <Link className="text-link" to={user ? '/report?category=icy_roads' : '/signin?next=%2Freport%3Fcategory%3Dicy_roads'}>
            {t('Report an icy road')} →
          </Link>}
        </div>
      )}
    </>
  )
}

function useMobileMenu() {
  // Move the same action between the menu and the account area at the CSS breakpoint.
  const [phone] = useState(() => window.matchMedia('(width < 640px)'))
  const [mobile, setMobile] = useState(phone.matches)
  useEffect(() => {
    const update = () => setMobile(phone.matches)
    phone.addEventListener('change', update)
    return () => phone.removeEventListener('change', update)
  }, [phone])
  return mobile
}

export default function NavBar() {
  const { language, t } = useLanguage()
  const { user, loading } = useAuth()
  const mobile = useMobileMenu()
  const isAdmin = user?.role === 'admin'
  const mobileLink = `${styles.link} ${styles.reportLink}`
  const mainAction = isAdmin ? (
    <NavLink to="/admin" className={mobile ? mobileLink : styles.admin}>
      {t('Admin')}
    </NavLink>
  ) : (
    <NavLink to="/report" className={mobile ? mobileLink : `primary ${styles.report}`}>
      <span aria-hidden="true" className={styles.plus}>+</span>{t('Report a problem')}
    </NavLink>
  )
  const guest = loading
    ? <span role="status" className={styles.loading}>{t('Loading…')}</span>
    : <Link className={styles.signIn} to="/signin">{t('Sign in')}</Link>

  return (
    <header className={styles.header}>
      <div className={styles.bar}>
        <Logo />
        <nav aria-label={t('Main')} className={styles.navigation}>
          <NavLink to="/" className={styles.link}>{t('Map')}</NavLink>
          {mobile && mainAction}
          <NavLink to="/track" className={styles.link}>{t('Track')}</NavLink>
          <NavLink to="/community" className={styles.link}>{t('Community')}</NavLink>
          <NavLink to="/awareness" className={styles.link}>{t('Awareness')}</NavLink>
          <NavLink to="/status" className={styles.link}>{t('City status')}</NavLink>
        </nav>
        <HeaderInfo />
        {!mobile && <div className={styles.account}>
          {!user && guest}
          {user && isAdmin && <span className={styles.name}>{user.name}</span>}
          {user && !isAdmin && <Link className={styles.name} to="/account">{user.name}</Link>}
          {user && !isAdmin && <SignOutButton />}
          {mainAction}
          {isAdmin && <SignOutButton />}
        </div>}
        {/* Anchor both panels to the end of the row, even when the bell has a button after it.
            The tools stay right-aligned even when the account buttons no longer fit on the same row. */}
        <div className={styles.tools}>
          <LanguageSwitch />
          <DisplaySettings />
          {!loading && <NotificationBell guest={!user} key={(user?.id ?? "guest") + language} />}
          {mobile && !isAdmin && <div className={styles.mobile}>
            {user ? (
              <Link className="icon-button" to="/account" aria-label={t('My account ({name})', { name: user.name })}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21a8 7 0 0 1 16 0" />
                </svg>
              </Link>
            ) : guest}
          </div>}
        </div>
      </div>
    </header>
  )
}

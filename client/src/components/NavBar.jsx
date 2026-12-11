import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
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

export default function NavBar() {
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
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-[3vw] py-2 text-[0.9375rem] xl:gap-x-8">
        <Logo />
        <nav aria-label="Main" className="order-last flex w-full flex-wrap items-center justify-between gap-1 font-semibold text-white sm:justify-start sm:gap-3 lg:order-none lg:w-auto lg:border-l lg:border-muted/30 lg:pl-4">
          <NavLink to="/" className="nav-item">Map</NavLink>
          <NavLink to="/report" className="nav-item">Report</NavLink>
          <NavLink to="/track" className="nav-item">Track</NavLink>
          <button className="py-2 text-light/80 sm:px-2" title="Coming soon" disabled>
            City status<span className="sr-only"> coming soon</span>
          </button>
        </nav>
        <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-3 font-semibold sm:gap-4">
          {loading ? <span role="status" className="text-muted">Loading…</span> : user ? (
            <>
              <Link className="max-w-40 truncate hover:underline" to={user.role === 'admin' ? '/admin' : '/account'}>
                {user.name}
              </Link>
              {user.role === 'admin' && <NavLink className="text-cyan hover:underline" to="/admin">Admin</NavLink>}
              <button className="hover:underline" disabled={sending} onClick={handleSignOut}>
                {sending ? 'Signing out…' : 'Sign out'}
              </button>
            </>
          ) : <Link className="hover:underline" to="/signin">Sign in</Link>}
          <Link className="primary gap-2" to="/report">
            <span aria-hidden="true" className="text-xl leading-none">+</span>Report a problem
          </Link>
        </div>
      </div>
      {error && <p role="alert" className="error-box">{error}</p>}
    </header>
  )
}

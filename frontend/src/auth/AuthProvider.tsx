import { startTransition, useEffect, useState, type ReactNode } from 'react'
import { saveDraft } from '../draft'
import { getMe, logout } from '../api'
import { AuthContext, type Session } from './AuthContext'
import type { PublicUser } from '../types'

type AuthProviderProps = { children: ReactNode }
const signedOut: Session = { user: null, loading: false, error: '', sessionEnded: false }

export function AuthProvider({ children }: AuthProviderProps) {
  const [session, setSession] = useState<Session>({ ...signedOut, loading: true })

  useEffect(() => {
    async function checkSession() {
      try {
        const { user } = await getMe()
        // A 401 may have already ended the session while this request was pending.
        setSession(current => current.loading ? { ...signedOut, user } : current)
      } catch {
        const error = 'Could not check your session. Refresh to try again.'
        setSession(current => current.loading ? { ...signedOut, error } : current)
      }
    }

    function onSessionEnded() {
      if (session.user) saveDraft(session.user.id, null)
      setSession({ ...signedOut, sessionEnded: true })
    }

    window.addEventListener('cityfix:session-ended', onSessionEnded)
    if (session.loading) checkSession()
    return () => window.removeEventListener('cityfix:session-ended', onSessionEnded)
  }, [session.user, session.loading])

  function signIn(user: PublicUser) {
    setSession({ ...signedOut, user })
  }

  async function signOut() {
    await logout()
    if (session.user) saveDraft(session.user.id, null)
    // Match Router's transition home so RequireAuth doesn't redirect us first.
    startTransition(() => setSession(signedOut))
  }

  return (
    <AuthContext value={{ ...session, signIn, signOut }}>
      {children}
    </AuthContext>
  )
}

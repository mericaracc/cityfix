import { createContext, startTransition, useContext, useEffect, useRef, useState } from 'react'
import { getMe, logout } from '../api'

const AuthContext = createContext(null)
const signedOut = { user: null, loading: false, error: '', sessionEnded: false }

export function AuthProvider({ children }) {
  const [session, setSession] = useState({ ...signedOut, loading: true })
  const channel = useRef(null)
  const latest = useRef(0)

  useEffect(() => {
    async function refresh() {
      // Ignore a late response if a newer check, login or logout happened.
      const id = ++latest.current
      try {
        const { user } = await getMe()
        if (id !== latest.current) return
        setSession((current) => ({
          ...signedOut, user, sessionEnded: !user && current.sessionEnded,
        }))
      } catch {
        if (id !== latest.current) return
        // A failed background check should leave an open report form intact.
        const error = 'Could not check your session. Refresh to try again.'
        setSession((current) => current.loading ? { ...signedOut, error } : current)
      }
    }

    function onSessionEnded() {
      latest.current++
      setSession({ ...signedOut, sessionEnded: true })
    }

    function onVisibilityChange() {
      if (document.visibilityState === 'visible') refresh()
    }

    refresh()
    window.addEventListener('cityfix:session-ended', onSessionEnded)
    document.addEventListener('visibilitychange', onVisibilityChange)
    if (typeof BroadcastChannel !== 'undefined') {
      channel.current = new BroadcastChannel('cityfix-auth')
      channel.current.onmessage = (event) => {
        if (event.data === 'changed') refresh()
      }
    }
    return () => {
      window.removeEventListener('cityfix:session-ended', onSessionEnded)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      channel.current?.close()
      channel.current = null
    }
  }, [])

  function changeUser(user) {
    latest.current++
    setSession({ ...signedOut, user })
    // Only announce the change. Each tab asks the server who is signed in.
    channel.current?.postMessage('changed')
  }

  async function signOut() {
    await logout()
    // Match Router's transition home so RequireAuth doesn't redirect us first.
    startTransition(() => changeUser(null))
  }

  return (
    <AuthContext.Provider value={{ ...session, signIn: changeUser, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}

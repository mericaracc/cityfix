import { createContext, useContext, useEffect, useState } from 'react'
import { getMe, logout } from '../api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getMe()
      .then((data) => setUser(data.user))
      .catch(() => setError('Could not check your session. Refresh to try again.'))
      .finally(() => setLoading(false))
  }, [])

  function signIn(user) {
    setError('')
    setUser(user)
  }

  async function signOut() {
    await logout()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, error, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}

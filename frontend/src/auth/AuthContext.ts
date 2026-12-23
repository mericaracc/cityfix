import { createContext, useContext } from 'react'
import type { PublicUser } from '../types'

export type Session = {
  user: PublicUser | null
  loading: boolean
  error: string
  sessionEnded: boolean
}

type Auth = Session & {
  signIn: (user: PublicUser) => void
  signOut: () => Promise<void>
}

export const AuthContext = createContext<Auth | null>(null)

export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth needs an AuthProvider')
  return auth
}

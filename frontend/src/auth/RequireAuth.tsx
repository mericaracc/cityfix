import type { ReactNode } from 'react'
import type { Role } from '../types'
import { useT } from '../i18n/useLanguage'
import { Navigate, useLocation } from 'react-router'
import { useAuth } from './AuthContext'
import styles from './RequireAuth.module.css'

type RequireAuthProps = { role: Role; children: ReactNode }

export default function RequireAuth({ role, children }: RequireAuthProps) {
  const t = useT()
  const { pathname, search, hash } = useLocation()
  const { user, loading, error } = useAuth()

  if (loading) return <p className={styles.loading} role="status">{t('Checking your session…')}</p>
  if (error) return <p role="alert" className={`error-box ${styles.error}`}>{t(error)}</p>
  if (user?.role !== role) {
    const portal = role === 'admin' ? '/admin/signin' : '/signin'
    const next = encodeURIComponent(pathname + search + hash)
    return <Navigate to={portal + '?next=' + next} replace />
  }
  return children
}

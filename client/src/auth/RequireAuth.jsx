import { useT } from '../i18n/LanguageProvider'
import { Navigate } from 'react-router-dom'
import { useAuth } from './AuthContext'

export default function RequireAuth({ role, children }) {
  const t = useT()
  const { user, loading, error } = useAuth()

  if (loading) return <p className="p-8" role="status">{t('Checking your session…')}</p>
  if (error) return <p role="alert" className="error-box m-8">{t(error)}</p>
  if (user?.role !== role) {
    return <Navigate to={role === 'admin' ? '/admin/signin' : '/signin'} replace />
  }
  return children
}

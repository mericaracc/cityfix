import { errorMessage } from '../errors'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { useT } from '../i18n/useLanguage'
import { useToast } from './useToast'
import styles from './SignOutButton.module.css'

type SignOutButtonProps = { mobile?: boolean }

export default function SignOutButton({ mobile = false }: SignOutButtonProps) {
  const t = useT()
  const showToast = useToast()
  const { signOut } = useAuth()
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function handleSignOut() {
    setSending(true)
    setError('')
    try {
      await signOut()
      navigate('/')
      showToast(t('Signed out'))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className={mobile ? styles.mobile : undefined}>
      <button type="button" className={mobile ? 'secondary' : styles.signOut}
        disabled={sending} onClick={handleSignOut}>
        {sending ? t('Signing out…') : t('Sign out')}
      </button>
      {error && <p role="alert" className="error-box">{t(error)}</p>}
    </div>
  )
}

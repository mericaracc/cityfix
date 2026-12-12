import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useT } from '../i18n/LanguageProvider'
import { useToast } from './Toast'

export default function SignOutButton({ mobile = false }) {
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
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className={mobile ? 'sm:hidden' : ''}>
      <button type="button" className={mobile ? 'secondary' : 'hover:underline'}
        disabled={sending} onClick={handleSignOut}>
        {sending ? t('Signing out…') : t('Sign out')}
      </button>
      {error && <p role="alert" className="error-box">{t(error)}</p>}
    </div>
  )
}

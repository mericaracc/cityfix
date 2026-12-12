import { useT } from '../i18n/LanguageProvider'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { login, register } from '../api'
import { useAuth } from '../auth/AuthContext'
import Button from '../components/Button'
import Field from '../components/Field'

function validate({ name, email, password }, registering) {
  const errors = {}
  if (registering && (name.length < 2 || name.length > 60)) {
    errors.name = 'Name must be between 2 and 60 characters'
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email address'
  }
  if (!password) errors.password = 'Enter your password'
  if (registering && (
    password.length < 8 || password.length > 72 || !/\p{L}/u.test(password) || !/[0-9]/.test(password)
  )) {
    errors.password = 'Password must be 8 to 72 characters and include a letter and a digit'
  }
  return errors
}

export function AuthForm({ registering = false, portal = 'resident' }) {
  const t = useT()
  const { signIn, loading, sessionEnded } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next') || ''
  // Reject protocol-relative URLs and backslashes that browsers treat as slashes.
  const internal = next.startsWith('/') && !next.startsWith('//') && !next.includes('\\') && !/\s/.test(next)
  const fallback = portal === 'admin' ? '/admin' : '/account'
  const destination = internal && !registering ? next : fallback
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const email = fields.get('email').trim()
    const password = fields.get('password')
    const name = fields.get('name')?.trim()
    const problems = validate({ name, email, password }, registering)
    setErrors(problems)
    const firstError = Object.keys(problems)[0]
    if (firstError) {
      setMessage('Check the highlighted fields and try again.')
      form.elements.namedItem(firstError).focus()
      return
    }

    setMessage('')
    setSending(true)
    try {
      const { user } = registering
        ? await register({ name, email, password })
        : await login({ email, password, portal })
      signIn(user)
      navigate(destination, { replace: true })
    } catch (err) {
      setMessage(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      {sessionEnded && !registering && (
        <p role="status">{t('Your session has ended. Please sign in again.')}</p>
      )}
      {message && <p className="error-box" role="alert">{t(message)}</p>}
      {registering && <Field name="name" label={t('Name')} autoComplete="name" error={errors.name} />}
      <Field name="email" label={t('Email')} type="email" autoComplete="username" error={errors.email} />
      <Field
        name="password"
        label={t('Password')}
        type="password"
        autoComplete={registering ? 'new-password' : 'current-password'}
        hint={registering ? t('Use 8–72 characters including a letter and a digit.') : ''}
        error={errors.password}
      />
      <Button disabled={loading || sending}>
        {sending ? t('Please wait…') : registering ? t('Create account') : t('Sign in')}
      </Button>
    </form>
  )
}

export default function SignInPage() {
  const t = useT()
  return (
    <section className="page-panel">
      <h1>{t('Resident sign in')}</h1>
      <AuthForm />
      <p>{t('New to CityFix?')} <Link to="/register">{t('Create an account')}</Link></p>
      <Link className="inline-block" to="/admin/signin">{t('Staff portal')}</Link>
    </section>
  )
}

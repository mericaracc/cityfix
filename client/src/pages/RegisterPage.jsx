import { useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { destinationFor, safeNext } from '../auth/redirects.js';
import { LIMITS } from '../constants.js';
import { validateRegistration } from '../validation.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import AuthCard from '../components/AuthCard.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import TextField from '../components/TextField.jsx';

const FIELDS = ['name', 'email', 'password'];

// Resident accounts only: staff accounts are created by the city (seed data).
export default function RegisterPage() {
  useDocumentTitle('Create an account');
  const { user, register } = useAuth();
  const [searchParams] = useSearchParams();
  const next = safeNext(searchParams.get('next'));
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Signed in (also right after registering): go on to My reports or ?next=.
  if (user) return <Navigate to={destinationFor(user, next)} replace />;

  function fieldProps(field) {
    return {
      id: field,
      value: values[field],
      error: errors[field],
      onChange: (event) => setValues((old) => ({ ...old, [field]: event.target.value })),
    };
  }

  // Show the messages next to the fields and put focus on the first wrong one,
  // so a screen reader reads its label and error together.
  function showFieldErrors(fieldErrors) {
    setErrors(fieldErrors);
    const firstInvalid = FIELDS.find((field) => fieldErrors[field]);
    if (firstInvalid) document.getElementById(firstInvalid).focus();
    return Boolean(firstInvalid);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError(null);
    if (showFieldErrors(validateRegistration(values))) return;

    setSubmitting(true);
    try {
      await register({ name: values.name.trim(), email: values.email.trim(), password: values.password });
    } catch (err) {
      setSubmitting(false);
      // 400: the server's `details` per field. 409: the email is taken, shown on the email field.
      if (err.details) showFieldErrors(err.details);
      else if (err.status === 409) showFieldErrors({ email: err.message });
      else setSubmitError(err);
    }
  }

  return (
    <AuthCard>
      <h1 className="text-3xl font-semibold tracking-tight">Create an account</h1>
      <p className="mt-2 text-muted">Keep every report you send in one place, on any device.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        <TextField {...fieldProps('name')} label="Your name" hint="Filled in for you on the report form." autoComplete="name" maxLength={LIMITS.accountName.max} />
        <TextField {...fieldProps('email')} label="Email" type="email" autoComplete="email" />
        <TextField
          {...fieldProps('password')}
          label="Password"
          hint={`At least ${LIMITS.password.min} characters.`}
          type="password"
          autoComplete="new-password"
        />
        {submitError && <ErrorMessage error={submitError} />}
        <button type="submit" className="btn-primary w-full py-2.5" disabled={submitting}>
          {submitting ? 'Creating your account…' : 'Create account'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link to={next ? `/login?next=${encodeURIComponent(next)}` : '/login'} className="link">
          Sign in
        </Link>
      </p>
      <p className="mt-4 text-center text-sm text-muted">
        You can also{' '}
        <Link to="/report" className="link">
          report without an account
        </Link>
        .
      </p>
    </AuthCard>
  );
}

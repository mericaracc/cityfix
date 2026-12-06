import { useRef, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { destinationFor, safeNext } from '../auth/redirects.js';
import { validateSignIn } from '../validation.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import AuthCard from '../components/AuthCard.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import TextField from '../components/TextField.jsx';

// The two tabs only change the heading and helper text: residents and staff use the same form
// and the server's answer (user.role) decides where they go next.
const TABS = [
  {
    id: 'resident',
    label: 'Resident',
    heading: 'Welcome back',
    helper: 'Sign in to keep all your reports in one place and follow them until they are fixed.',
  },
  {
    id: 'staff',
    label: 'City staff',
    heading: 'City staff sign-in',
    helper: 'Use the account the city gave you. You will go straight to the staff portal.',
  },
];

// Accessible tabs: arrow keys move between them, only the selected tab is in the Tab order.
function RoleTabs({ selected, onSelect }) {
  const tabRefs = useRef([]);

  function handleKeyDown(event, index) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    const step = event.key === 'ArrowRight' ? 1 : -1;
    const nextIndex = (index + step + TABS.length) % TABS.length;
    onSelect(TABS[nextIndex].id);
    tabRefs.current[nextIndex].focus();
  }

  return (
    <div role="tablist" aria-label="I am signing in as" className="grid grid-cols-2 rounded-lg bg-gray-100 p-1 text-sm font-medium">
      {TABS.map((tab, index) => {
        const isSelected = tab.id === selected;
        return (
          <button
            key={tab.id}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={isSelected}
            aria-controls="sign-in-panel"
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onSelect(tab.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`rounded-md py-2 ${isSelected ? 'border border-rule bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export default function LoginPage() {
  useDocumentTitle('Sign in');
  const { user, signIn } = useAuth();
  const [searchParams] = useSearchParams();
  const next = safeNext(searchParams.get('next'));
  // The footer link "City staff sign-in" (?as=staff) and staff pages open the staff tab.
  const [tab, setTab] = useState(searchParams.get('as') === 'staff' || next?.startsWith('/staff') ? 'staff' : 'resident');
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Already signed in (or just signed in): go on. This is also how a successful sign-in redirects.
  if (user) return <Navigate to={destinationFor(user, next)} replace />;

  const current = TABS.find((item) => item.id === tab);

  function fieldProps(field) {
    return {
      id: field,
      value: values[field],
      error: errors[field],
      onChange: (event) => setValues((old) => ({ ...old, [field]: event.target.value })),
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError(null);
    const validationErrors = validateSignIn(values);
    setErrors(validationErrors);
    const firstInvalid = Object.keys(validationErrors)[0];
    if (firstInvalid) {
      document.getElementById(firstInvalid).focus();
      return;
    }

    setSubmitting(true);
    try {
      await signIn(values.email.trim(), values.password);
    } catch (err) {
      // e.g. 401 "Wrong email or password"; role="alert" in ErrorMessage announces it.
      setSubmitError(err);
      setSubmitting(false);
    }
  }

  return (
    <AuthCard>
      <RoleTabs selected={tab} onSelect={setTab} />
      <div role="tabpanel" id="sign-in-panel" aria-labelledby={`tab-${tab}`} className="mt-6">
        <h1 className="text-3xl font-semibold tracking-tight">{current.heading}</h1>
        <p className="mt-2 text-muted">{current.helper}</p>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          <TextField {...fieldProps('email')} label="Email" type="email" autoComplete="email" />
          <TextField {...fieldProps('password')} label="Password" type="password" autoComplete="current-password" />
          {submitError && <ErrorMessage error={submitError} />}
          <button type="submit" className="btn-primary w-full py-2.5" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>

      <p className="mt-6 text-center text-sm text-muted">
        New to CityFix?{' '}
        <Link to={next ? `/register?next=${encodeURIComponent(next)}` : '/register'} className="link">
          Create an account
        </Link>
      </p>

      <div className="mt-8 rounded-lg border border-rule bg-gray-50 p-4 text-sm">
        <p className="font-semibold">You do not need an account to report.</p>
        <p className="mt-1 text-muted">
          Anyone can report a problem and track it with a code like <span className="whitespace-nowrap font-mono">CF-7K2Q9M</span>. An account
          just keeps all your reports in one place.
        </p>
        <Link to="/report" className="link mt-3 inline-block">
          Report without signing in
        </Link>
      </div>
    </AuthCard>
  );
}

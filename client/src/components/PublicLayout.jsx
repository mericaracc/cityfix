import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import useFocusOnNavigate from '../hooks/useFocusOnNavigate.js';
import DisplaySettings from './DisplaySettings.jsx';
import { LogoMark } from './Icons.jsx';
import SkipLink from './SkipLink.jsx';
import UserMenu from './UserMenu.jsx';

// The resident portal (SPEC v7): every page except /staff/*.
const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/issues', label: 'Browse reports' },
  { to: '/track', label: 'Track my report' },
  { to: '/status', label: 'City status' },
  { to: '/dashboard', label: 'Dashboard' },
];

// The current page gets a light gray pill and dark text (NavLink also sets aria-current="page").
function navLinkClass({ isActive }) {
  return `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? 'bg-gray-100 text-ink' : 'text-muted hover:bg-gray-50 hover:text-ink'
  }`;
}

// `children` replaces the routed page; the staff guard uses it to show its 403 message in this layout.
export default function PublicLayout({ children }) {
  const { user } = useAuth();
  const mainRef = useFocusOnNavigate();

  return (
    <div className="flex min-h-screen flex-col">
      <SkipLink />

      {/* White bar with a light bottom border. Not sticky on purpose: on phones (and with
          larger text) a fixed header would cover the focused element (WCAG 2.4.11). */}
      <header className="border-b border-rule bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          {/* Thin settings strip above the main header row. */}
          <div className="flex justify-end border-b border-rule py-1.5">
            <DisplaySettings />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-3">
            <Link to="/" className="brand-link flex items-center gap-2">
              <LogoMark />
              <span className="text-lg font-semibold tracking-tight">
                CityFix <span className="font-normal text-muted">Sarajevo</span>
              </span>
            </Link>
            <nav aria-label="Main" className="flex flex-wrap items-center gap-x-1 gap-y-2">
              {NAV_LINKS.map((link) => (
                <NavLink key={link.to} to={link.to} end={link.end} className={navLinkClass}>
                  {link.label}
                </NavLink>
              ))}
            </nav>
            <div className="flex flex-wrap items-center gap-2">
              {user ? (
                <UserMenu />
              ) : (
                <NavLink to="/login" className={navLinkClass}>
                  Sign in
                </NavLink>
              )}
              <Link to="/report" className="btn-primary">
                Report a problem
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main id="main" ref={mainRef} tabIndex={-1} className="flex-1 focus:outline-none">
        {children ?? <Outlet />}
      </main>

      <footer className="border-t border-rule bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted sm:px-6 md:flex-row md:items-start md:justify-between">
          <div className="space-y-1">
            <p className="font-semibold text-ink">CityFix Sarajevo</p>
            <p>A cleaner, safer and more accessible city, one report at a time.</p>
            <p>Demo data — the seeded reports are examples, not real reports.</p>
          </div>
          <nav aria-label="Staff">
            {/* ?as=staff opens the sign-in page on the "City staff" tab. */}
            <Link to="/login?as=staff" className="link">
              City staff sign-in
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

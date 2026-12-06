import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import DisplaySettings from './DisplaySettings.jsx';
import { LogoMark } from './Icons.jsx';

const NAV_LINKS = [
  { to: '/issues', label: 'Browse reports' },
  { to: '/track', label: 'Track' },
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/status', label: 'City status' },
];

// The current page gets a light gray pill and dark text (NavLink also sets aria-current="page").
function navLinkClass({ isActive }) {
  return `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? 'bg-gray-100 text-ink' : 'text-muted hover:bg-gray-50 hover:text-ink'
  }`;
}

export default function Layout() {
  const { pathname } = useLocation();
  const mainRef = useRef(null);
  const previousPath = useRef(pathname);

  // In a single-page app the browser does not announce a new page.
  // Moving focus to <main> after navigation puts screen-reader and keyboard
  // users at the start of the new content, like a normal page load would.
  useEffect(() => {
    if (previousPath.current === pathname) return; // first load: nothing to move
    previousPath.current = pathname;
    window.scrollTo(0, 0);
    mainRef.current?.focus();
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-ink px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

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
                <NavLink key={link.to} to={link.to} className={navLinkClass}>
                  {link.label}
                </NavLink>
              ))}
              <Link to="/report" className="btn-primary ml-2">
                Report a problem
              </Link>
            </nav>
          </div>
        </div>
      </header>

      <main id="main" ref={mainRef} tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>

      <footer className="border-t border-rule bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted sm:px-6 md:flex-row md:items-start md:justify-between">
          <div className="space-y-1">
            <p className="font-semibold text-ink">CityFix Sarajevo</p>
            <p>A cleaner, safer and more accessible city, one report at a time.</p>
            <p>Demo data — the seeded reports are examples, not real reports.</p>
          </div>
          <nav aria-label="Staff">
            <Link to="/admin" className="link">
              City staff sign-in
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

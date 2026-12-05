import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import DisplaySettings from './DisplaySettings.jsx';
import { LogoMark } from './Icons.jsx';

const NAV_LINKS = [
  { to: '/issues', label: 'Browse reports' },
  { to: '/track', label: 'Track' },
  { to: '/dashboard', label: 'Dashboard' },
];

function navLinkClass({ isActive }) {
  return `rounded-md px-3 py-2 font-medium ${
    isActive ? 'bg-teal-50 text-teal-900 underline decoration-2 underline-offset-4' : 'text-slate-700 hover:text-teal-800'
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

      <header className="border-b border-slate-200 bg-white">
        {/* Thin settings strip above the main header row. */}
        <div className="border-b border-slate-100 bg-slate-50">
          <div className="mx-auto flex max-w-6xl justify-end px-4 py-1.5 sm:px-6">
            <DisplaySettings />
          </div>
        </div>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
          <Link to="/" className="brand-link flex items-center gap-2.5 rounded-md">
            <LogoMark />
            <span className="text-xl font-extrabold tracking-tight text-harbor">
              CityFix <span className="font-semibold text-teal-700">Sarajevo</span>
            </span>
          </Link>
          <nav aria-label="Main" className="flex flex-wrap items-center gap-1">
            {NAV_LINKS.map((link) => (
              <NavLink key={link.to} to={link.to} className={navLinkClass}>
                {link.label}
              </NavLink>
            ))}
            <Link to="/report" className="btn-primary ml-1">
              Report a problem
            </Link>
          </nav>
        </div>
      </header>

      <main id="main" ref={mainRef} tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="space-y-1">
            <p>CityFix Sarajevo: a cleaner, safer and more accessible city, one report at a time.</p>
            <p>Demo data — the seeded reports are examples, not real reports.</p>
          </div>
          <nav aria-label="Staff">
            <Link to="/admin" className="font-medium text-slate-700 underline underline-offset-4 hover:text-teal-800">
              City staff sign-in
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

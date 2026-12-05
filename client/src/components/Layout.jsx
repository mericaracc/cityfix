import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import DisplaySettings from './DisplaySettings.jsx';
import { LogoMark } from './Icons.jsx';

// `number` matches the big number in each page's header (PageHeader); 01 is "Report a problem".
const NAV_LINKS = [
  { to: '/issues', number: '02', label: 'Browse reports' },
  { to: '/track', number: '03', label: 'Track' },
  { to: '/dashboard', number: '04', label: 'Dashboard' },
  { to: '/status', number: '05', label: 'City status' },
];

// The current page is marked with a thick red underline (NavLink also sets aria-current="page").
function navLinkClass({ isActive }) {
  return `inline-flex items-baseline gap-1.5 px-2 py-2 font-bold underline-offset-[6px] ${
    isActive ? 'underline decoration-signal decoration-[3px]' : 'hover:underline hover:decoration-2'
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
        className="sr-only z-50 bg-ink px-4 py-3 font-bold text-paper focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      <header className="border-b-2 border-ink">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          {/* Thin settings strip above the main header row. */}
          <div className="flex justify-end border-b border-rule py-1.5">
            <DisplaySettings />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
            <Link to="/" className="brand-link flex items-center gap-2.5">
              <LogoMark />
              <span className="text-2xl font-black leading-none tracking-tight">
                CityFix <span className="font-normal">Sarajevo</span>
              </span>
            </Link>
            <nav aria-label="Main" className="flex flex-wrap items-center gap-x-1 gap-y-2">
              {NAV_LINKS.map((link) => (
                <NavLink key={link.to} to={link.to} className={navLinkClass}>
                  <span aria-hidden="true" className="text-xs font-bold tabular-nums text-signal">
                    {link.number}
                  </span>
                  {link.label}
                </NavLink>
              ))}
              <Link to="/report" className="btn-primary ml-1">
                Report a problem
              </Link>
            </nav>
          </div>
        </div>
      </header>

      <main id="main" ref={mainRef} tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>

      <footer className="border-t-2 border-ink">
        <div className="mx-auto grid max-w-6xl gap-4 px-4 py-8 text-sm sm:px-6 md:grid-cols-12 md:gap-x-6">
          <p className="font-black tracking-tight md:col-span-3">CityFix Sarajevo</p>
          <div className="space-y-1 text-muted md:col-span-6">
            <p>A cleaner, safer and more accessible city, one report at a time.</p>
            <p>Demo data — the seeded reports are examples, not real reports.</p>
          </div>
          <nav aria-label="Staff" className="md:col-span-3 md:text-right">
            <Link to="/admin" className="link">
              City staff sign-in
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

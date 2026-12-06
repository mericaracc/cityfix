import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import useFocusOnNavigate from '../hooks/useFocusOnNavigate.js';
import DisplaySettings from './DisplaySettings.jsx';
import { ArrowLeftIcon, DistrictsIcon, DownloadIcon, LogoMark, MenuIcon, OverviewIcon, QueueIcon, SearchIcon } from './Icons.jsx';
import SkipLink from './SkipLink.jsx';

// The staff portal (SPEC v7): top bar + left sidebar. Only rendered for staff (see RequireStaff).
const SIDEBAR_LINKS = [
  { to: '/staff', label: 'Overview', Icon: OverviewIcon, end: true },
  { to: '/staff/queue', label: 'Report queue', Icon: QueueIcon },
  { to: '/staff/districts', label: 'Districts', Icon: DistrictsIcon },
  { to: '/staff/data', label: 'Open data', Icon: DownloadIcon },
];

// Active page: light red tint and dark red text (NavLink also sets aria-current="page").
function sidebarLinkClass({ isActive }) {
  return `flex items-center gap-3 rounded-lg px-3 py-2 font-medium ${
    isActive ? 'bg-red-50 text-signal-dark' : 'text-ink hover:bg-gray-100'
  }`;
}

// The search box sends the words to the report queue as ?q=, where the list is filtered.
function QueueSearch() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') ?? '';
  const [query, setQuery] = useState(urlQuery);

  // Keep the box in sync when the queue's own filters change ?q.
  useEffect(() => {
    setQuery(urlQuery);
  }, [urlQuery]);

  function handleSubmit(event) {
    event.preventDefault();
    // On the queue keep its other filters; from any other page start a fresh search.
    const next = new URLSearchParams(pathname === '/staff/queue' ? searchParams : undefined);
    if (query.trim()) next.set('q', query.trim());
    else next.delete('q');
    navigate(`/staff/queue?${next}`);
  }

  return (
    <form role="search" aria-label="Report queue" onSubmit={handleSubmit} className="relative w-full md:max-w-sm">
      <label htmlFor="staff-search" className="sr-only">
        Search reports by code, title or street
      </label>
      <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
      <input
        id="staff-search"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search by code, title or street"
        className="input pl-10"
      />
    </form>
  );
}

export default function StaffLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const mainRef = useFocusOnNavigate();
  // Small screens only: the sidebar is hidden behind a "Menu" button.
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Leave the portal first, otherwise the staff guard would send us to /login.
  function handleSignOut() {
    navigate('/');
    signOut();
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <SkipLink />

      {/* Not sticky, like the public header, so it never covers the focused element. */}
      <header className="border-b border-rule bg-white">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="staff-sidebar"
            onClick={() => setMenuOpen((open) => !open)}
            className="btn-secondary px-3 lg:hidden"
          >
            <MenuIcon className="h-5 w-5" />
            Menu
          </button>
          <Link to="/staff" className="brand-link flex items-center gap-2 lg:w-56">
            <LogoMark />
            <span className="text-lg font-semibold tracking-tight">
              CityFix <span className="font-normal text-muted">Sarajevo</span>
            </span>
          </Link>
          <div className="order-last w-full md:order-none md:w-auto md:flex-1">
            <QueueSearch />
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">City staff</span>
            <p className="text-sm leading-tight">
              <span className="block font-semibold">{user.name}</span>
              {user.municipality && <span className="block text-muted">{user.municipality}</span>}
            </p>
            <button type="button" onClick={handleSignOut} className="btn-secondary">
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="lg:flex">
        <aside
          id="staff-sidebar"
          className={`${menuOpen ? 'block' : 'hidden'} border-b border-rule bg-white px-3 py-4 lg:block lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r`}
        >
          <nav aria-label="Staff portal">
            <ul className="space-y-1">
              {SIDEBAR_LINKS.map(({ to, label, Icon, end }) => (
                <li key={to}>
                  <NavLink to={to} end={end} className={sidebarLinkClass}>
                    <Icon className="h-5 w-5 shrink-0" />
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="mt-4 border-t border-rule pt-4">
              <Link to="/" className="flex items-center gap-3 rounded-lg px-3 py-2 font-medium text-ink hover:bg-gray-100">
                <ArrowLeftIcon className="h-5 w-5 shrink-0" />
                Public site
              </Link>
            </div>
          </nav>
          <div className="mt-4 border-t border-rule px-3 pt-4">
            <DisplaySettings />
          </div>
        </aside>

        <main id="main" ref={mainRef} tabIndex={-1} className="min-w-0 flex-1 px-4 py-8 focus:outline-none sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

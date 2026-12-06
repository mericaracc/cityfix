import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { ChevronDownIcon, UserIcon } from './Icons.jsx';

// The signed-in user's name as a disclosure button (aria-expanded) that shows a short list of links.
// A plain list of links, not an ARIA "menu": Tab moves through it like any other links.
export default function UserMenu() {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const buttonRef = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Close after moving to another page.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Close on a click outside the menu, and on Escape (focus goes back to the button).
  useEffect(() => {
    if (!open) return undefined;
    function handleClick(event) {
      if (!wrapperRef.current.contains(event.target)) setOpen(false);
    }
    function handleKey(event) {
      if (event.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current.focus();
    }
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  // Leave first: on a members-only page the guard would otherwise send us to /login.
  function handleSignOut() {
    navigate('/');
    signOut();
  }

  const itemClass = 'block w-full rounded-md px-3 py-2 text-left text-sm font-medium text-ink hover:bg-gray-100';

  return (
    <div ref={wrapperRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls="user-menu"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex max-w-[12rem] items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-ink hover:bg-gray-100"
      >
        <UserIcon className="h-4 w-4 shrink-0" />
        <span className="truncate">{user.name}</span>
        <ChevronDownIcon className="h-4 w-4 shrink-0" />
      </button>
      {open && (
        <ul id="user-menu" className="absolute right-0 z-20 mt-1 w-48 rounded-lg border border-rule bg-white p-1 shadow-sm">
          <li>
            <Link to="/my-reports" className={itemClass}>
              My reports
            </Link>
          </li>
          {user.role === 'staff' && (
            <li>
              <Link to="/staff" className={itemClass}>
                Staff portal
              </Link>
            </li>
          )}
          <li>
            <button type="button" onClick={handleSignOut} className={itemClass}>
              Sign out
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}

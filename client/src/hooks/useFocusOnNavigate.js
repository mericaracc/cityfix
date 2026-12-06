import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

// In a single-page app the browser does not announce a new page.
// Moving focus to <main> after navigation puts screen-reader and keyboard
// users at the start of the new content, like a normal page load would.
// Returns the ref to put on <main> (which needs tabIndex={-1}).
export default function useFocusOnNavigate() {
  const { pathname } = useLocation();
  const mainRef = useRef(null);
  const previousPath = useRef(pathname);

  useEffect(() => {
    if (previousPath.current === pathname) return; // first load: nothing to move
    previousPath.current = pathname;
    window.scrollTo(0, 0);
    mainRef.current?.focus();
  }, [pathname]);

  return mainRef;
}

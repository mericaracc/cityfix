import { useEffect, useState } from 'react';

// useState that is saved in the browser's localStorage as JSON, so it survives page reloads.
export default function useStoredState(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = window.localStorage.getItem(key);
      return saved === null ? initialValue : JSON.parse(saved);
    } catch {
      // Corrupt JSON or storage disabled (private mode): start fresh.
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      if (value === null) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage full or disabled: the app keeps working for this visit.
    }
  }, [key, value]);

  return [value, setValue];
}

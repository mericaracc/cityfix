import { useEffect, useState } from 'react';

// useState that is saved in the browser (localStorage by default) as JSON,
// so it survives page reloads. Pass window.sessionStorage to forget it when the tab closes.
export default function useStoredState(key, initialValue, storage = window.localStorage) {
  const [value, setValue] = useState(() => {
    try {
      const saved = storage.getItem(key);
      return saved === null ? initialValue : JSON.parse(saved);
    } catch {
      // Corrupt JSON or storage disabled (private mode): start fresh.
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      if (value === null) storage.removeItem(key);
      else storage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage full or disabled: the app keeps working for this visit.
    }
  }, [key, value, storage]);

  return [value, setValue];
}

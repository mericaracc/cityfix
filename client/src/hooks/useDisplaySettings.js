import { useLayoutEffect } from 'react';
import useStoredState from './useStoredState.js';

// Saved in this browser only (see SPEC.md F3).
const STORAGE_KEY = 'cityfix.display';
const DEFAULTS = { highContrast: false, largeText: false };

// The two display options are plain classes on <html>; index.css does the rest
// (`html.hc` = high contrast, `html.text-lg-mode` = larger root font size).
export default function useDisplaySettings() {
  const [stored, setStored] = useStoredState(STORAGE_KEY, DEFAULTS);
  // Merge with the defaults so an old or hand-edited value cannot break the page.
  const settings = { ...DEFAULTS, ...stored };

  // useLayoutEffect runs before the browser paints, so the first frame already
  // has the right colours and text size (no flash of the default look).
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('hc', settings.highContrast);
    root.classList.toggle('text-lg-mode', settings.largeText);
  }, [settings.highContrast, settings.largeText]);

  function toggle(name) {
    setStored((current) => {
      const merged = { ...DEFAULTS, ...current };
      return { ...merged, [name]: !merged[name] };
    });
  }

  return { settings, toggle };
}

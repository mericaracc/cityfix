import { useEffect } from 'react';

// A unique tab title per page tells screen-reader users where they landed.
export default function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | CityFix Sarajevo` : 'CityFix Sarajevo';
  }, [title]);
}

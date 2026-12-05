import { useCallback, useEffect, useState } from 'react';

// Runs an async loader (one of the api.js functions) and tracks its state.
// `deps` works like useEffect's list: the loader re-runs when one of them changes.
// `setData` lets a page update the result locally, e.g. after an upvote.
export default function useFetch(loader, deps) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    // Ignore answers that arrive after the inputs changed or the page was left,
    // so a slow old request can never overwrite newer data.
    let ignore = false;
    setLoading(true);
    setError(null);

    loader()
      .then((result) => {
        if (!ignore) setData(result);
      })
      .catch((err) => {
        if (!ignore) setError(err);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
    // The loader is a new function on every render, so it cannot be a dependency itself.
    // The caller lists what it depends on (`deps`); reloadCount forces a re-run.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadCount]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);

  return { data, setData, error, loading, reload };
}

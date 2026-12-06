import { useSearchParams } from 'react-router-dom';

const FILTER_KEYS = ['q', 'district', 'category', 'status', 'sort'];

// The report filters live in the URL (?q=&district=&category=&status=&sort=),
// so a filtered list can be bookmarked or shared. Used by Browse and the staff queue.
export default function useIssueFilters() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) ?? '']));
  if (!filters.sort) filters.sort = 'newest';

  // Writes changes to the URL; an empty value removes the parameter.
  function updateFilters(changes) {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    // replace: filter tweaks should not fill the browser history.
    setSearchParams(next, { replace: true });
  }

  function clearFilters() {
    setSearchParams({}, { replace: true });
  }

  const hasFilters = FILTER_KEYS.some((key) => key !== 'sort' && filters[key]);

  return { filters, updateFilters, clearFilters, hasFilters };
}

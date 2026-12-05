import { useEffect, useState } from 'react';
import { CATEGORIES, DISTRICTS, SORT_OPTIONS, STATUSES } from '../constants.js';

function SelectField({ id, label, value, onChange, children }) {
  return (
    <div>
      <label htmlFor={id} className="label micro">
        {label}
      </label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className="input">
        {children}
      </select>
    </div>
  );
}

// Dropdowns apply immediately; the search box applies when the form is
// submitted, so the list does not reload on every keystroke.
export default function IssueFilters({ filters, onChange, onClear }) {
  const [q, setQ] = useState(filters.q);

  // Keep the search box in sync when the URL changes (back button, "Clear").
  useEffect(() => {
    setQ(filters.q);
  }, [filters.q]);

  function handleSubmit(event) {
    event.preventDefault();
    onChange({ q: q.trim() });
  }

  return (
    <form role="search" aria-label="Filter reports" onSubmit={handleSubmit} className="grid gap-4 border-y border-ink py-5 sm:grid-cols-2 lg:grid-cols-6">
      <div className="sm:col-span-2">
        <label htmlFor="filter-q" className="label micro">
          Search
        </label>
        <input id="filter-q" type="search" value={q} onChange={(event) => setQ(event.target.value)} placeholder="e.g. pothole, ramp" className="input" />
      </div>
      <SelectField id="filter-district" label="District" value={filters.district} onChange={(value) => onChange({ district: value })}>
        <option value="">All districts</option>
        {DISTRICTS.map((district) => (
          <option key={district.id} value={district.id}>
            {district.label}
          </option>
        ))}
      </SelectField>
      <SelectField id="filter-category" label="Category" value={filters.category} onChange={(value) => onChange({ category: value })}>
        <option value="">All categories</option>
        {CATEGORIES.map((category) => (
          <option key={category.id} value={category.id}>
            {category.label}
          </option>
        ))}
      </SelectField>
      <SelectField id="filter-status" label="Status" value={filters.status} onChange={(value) => onChange({ status: value })}>
        <option value="">All statuses</option>
        {STATUSES.map((status) => (
          <option key={status.id} value={status.id}>
            {status.label}
          </option>
        ))}
      </SelectField>
      <SelectField id="filter-sort" label="Sort by" value={filters.sort} onChange={(value) => onChange({ sort: value })}>
        {SORT_OPTIONS.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </SelectField>
      <div className="flex flex-wrap gap-3 sm:col-span-2 lg:col-span-6">
        <button type="submit" className="btn-primary">
          Apply search
        </button>
        <button type="button" onClick={onClear} className="btn-secondary">
          Clear filters
        </button>
      </div>
    </form>
  );
}

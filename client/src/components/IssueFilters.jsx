import { useEffect, useState } from 'react';
import { CATEGORIES, DISTRICTS, SORT_OPTIONS, STATUSES } from '../constants.js';

function SelectField({ id, label, value, onChange, children }) {
  return (
    <div>
      <label htmlFor={id} className="label text-sm">
        {label}
      </label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className="input">
        {children}
      </select>
    </div>
  );
}

// Dropdowns apply immediately; the two text boxes apply when the form is
// submitted, so the list does not reload on every keystroke.
export default function IssueFilters({ filters, onChange, onClear }) {
  const [q, setQ] = useState(filters.q);
  const [district, setDistrict] = useState(filters.district);

  // Keep the text boxes in sync when the URL changes (back button, "Clear").
  useEffect(() => {
    setQ(filters.q);
    setDistrict(filters.district);
  }, [filters.q, filters.district]);

  function handleSubmit(event) {
    event.preventDefault();
    onChange({ q: q.trim(), district: district.trim() });
  }

  return (
    <form role="search" aria-label="Filter reports" onSubmit={handleSubmit} className="card grid gap-4 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-6">
      <div className="sm:col-span-2">
        <label htmlFor="filter-q" className="label text-sm">
          Search
        </label>
        <input id="filter-q" type="search" value={q} onChange={(event) => setQ(event.target.value)} placeholder="e.g. pothole, ramp" className="input" />
      </div>
      <div>
        <label htmlFor="filter-district" className="label text-sm">
          District
        </label>
        <input
          id="filter-district"
          list="filter-district-options"
          value={district}
          onChange={(event) => setDistrict(event.target.value)}
          className="input"
        />
        <datalist id="filter-district-options">
          {DISTRICTS.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
      </div>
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

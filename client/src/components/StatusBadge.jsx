import { findStatus } from '../constants.js';
import { StatusIcon } from './Icons.jsx';

// Status is shown as a tinted pill with an icon AND a word, never by colour alone.
export default function StatusBadge({ status }) {
  const { label, badgeClass } = findStatus(status);
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-sm font-medium ${badgeClass}`}>
      <StatusIcon status={status} className="h-4 w-4" />
      {label}
    </span>
  );
}

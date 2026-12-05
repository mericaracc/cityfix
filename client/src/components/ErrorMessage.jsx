import { AlertIcon } from './Icons.jsx';

// Shown when a request fails. role="alert" announces it immediately.
export default function ErrorMessage({ error, onRetry }) {
  return (
    <div role="alert" className="flex flex-col gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4 text-rose-900 sm:flex-row sm:items-center">
      <AlertIcon className="h-6 w-6 shrink-0" />
      <p className="flex-1">{error.message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary">
          Try again
        </button>
      )}
    </div>
  );
}

import { useState } from 'react';
import { CopyIcon } from './Icons.jsx';

export default function CopyButton({ text, label = 'Copy' }) {
  const [message, setMessage] = useState('');

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setMessage('Copied to clipboard.');
    } catch {
      // Clipboard can be blocked (e.g. non-HTTPS or denied permission).
      setMessage('Copying is blocked in this browser. Select the code and copy it manually.');
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <button type="button" onClick={handleCopy} className="btn-secondary">
        <CopyIcon className="h-4 w-4" />
        {label}
      </button>
      <p aria-live="polite" className="min-h-[1.25rem] text-sm text-slate-700">
        {message}
      </p>
    </div>
  );
}

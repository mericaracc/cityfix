import CopyButton from './CopyButton.jsx';

// The tracking code printed like a ticket stub: the one thing a reporter
// must keep, so it gets the most visual weight on the success screen.
export default function TrackingTicket({ code }) {
  return (
    <div className="mx-auto w-full max-w-md border-2 border-ink bg-white px-6 py-6 text-center">
      <p className="micro">Your tracking code</p>
      <p className="my-3 select-all break-all font-mono text-4xl font-bold tracking-wider sm:text-5xl">{code}</p>
      {/* Dashed line like the tear-off edge of a ticket. */}
      <div className="mb-4 border-t-2 border-dashed border-ink" aria-hidden="true" />
      <CopyButton text={code} label="Copy code" />
    </div>
  );
}

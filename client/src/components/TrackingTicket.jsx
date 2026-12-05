import CopyButton from './CopyButton.jsx';

// The tracking code printed like a ticket stub: the one thing a reporter
// must keep, so it gets the most visual weight on the success screen.
export default function TrackingTicket({ code }) {
  return (
    <div className="ticket mx-auto w-full max-w-md px-8 py-6 text-center">
      <p className="text-sm font-semibold text-slate-600">Your tracking code</p>
      <p className="my-3 select-all break-all font-mono text-4xl font-bold tracking-wider text-harbor sm:text-5xl">
        {code}
      </p>
      <div className="mx-6 mb-4 border-t-2 border-dashed border-slate-200" aria-hidden="true" />
      <CopyButton text={code} label="Copy code" />
    </div>
  );
}

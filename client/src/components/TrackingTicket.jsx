import CopyButton from './CopyButton.jsx';

// The tracking code in its own card: the one thing a reporter
// must keep, so it gets the most visual weight on the success screen.
export default function TrackingTicket({ code }) {
  return (
    <div className="card mx-auto w-full max-w-md px-6 py-6 text-center">
      <p className="text-sm font-medium text-muted">Your tracking code</p>
      <p className="my-3 select-all break-all font-mono text-3xl font-semibold tracking-wider sm:text-4xl">{code}</p>
      <div className="mb-4 border-t border-rule" aria-hidden="true" />
      <CopyButton text={code} label="Copy code" />
    </div>
  );
}

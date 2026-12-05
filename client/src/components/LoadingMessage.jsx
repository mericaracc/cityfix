// role="status" makes screen readers announce the text politely.
export default function LoadingMessage({ children = 'Loading…' }) {
  return (
    <p role="status" className="flex items-center gap-3 py-10 text-slate-600">
      <span className="h-5 w-5 rounded-full border-2 border-slate-300 border-t-teal-700 motion-safe:animate-spin" aria-hidden="true" />
      {children}
    </p>
  );
}

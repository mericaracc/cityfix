export default function EmptyState({ title, children }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-slate-300 px-6 py-10 text-center">
      <p className="text-lg font-semibold">{title}</p>
      <div className="mt-2 text-slate-600">{children}</div>
    </div>
  );
}

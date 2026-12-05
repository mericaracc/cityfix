export default function EmptyState({ title, children }) {
  return (
    <div className="border-y-2 border-ink py-10">
      <p className="text-2xl font-black tracking-tight">{title}</p>
      <div className="mt-2 text-muted">{children}</div>
    </div>
  );
}

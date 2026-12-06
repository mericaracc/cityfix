export default function EmptyState({ title, children }) {
  return (
    <div className="card px-5 py-10 text-center">
      <p className="text-lg font-semibold">{title}</p>
      <div className="mt-2 text-muted">{children}</div>
    </div>
  );
}

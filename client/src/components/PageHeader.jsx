// Every page has exactly one <h1>; this keeps their look consistent:
// a calm semibold title with a short muted intro underneath.
export default function PageHeader({ title, children }) {
  return (
    <div className="mb-10">
      <h1 className="max-w-4xl break-words text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      {children && <p className="mt-3 max-w-2xl text-lg text-muted">{children}</p>}
    </div>
  );
}

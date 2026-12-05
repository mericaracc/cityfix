// Every page has exactly one <h1>; this keeps their look consistent.
export default function PageHeader({ title, children }) {
  return (
    <div className="mb-8 max-w-2xl">
      <h1 className="text-3xl font-extrabold tracking-tight text-harbor sm:text-4xl">{title}</h1>
      {children && <p className="mt-3 text-lg text-slate-700">{children}</p>}
    </div>
  );
}

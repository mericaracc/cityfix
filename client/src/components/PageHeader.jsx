// Every Swiss page has exactly one <h1>; this keeps their look consistent.
// `number` is the page's place in the main navigation ("01" Report, "02" Browse…),
// shown in the left grid column like a poster index. It is decoration only.
export default function PageHeader({ number, title, children }) {
  return (
    <div className="mb-10 grid gap-y-2 border-t-2 border-ink pt-4 md:grid-cols-12 md:gap-x-6">
      <p aria-hidden="true" className="text-2xl font-black tabular-nums text-signal md:col-span-2">
        {number}
      </p>
      <div className="md:col-span-10">
        <h1 className="max-w-4xl break-words text-4xl font-black leading-none tracking-tight sm:text-6xl">{title}</h1>
        {children && <p className="mt-4 max-w-2xl text-lg text-muted">{children}</p>}
      </div>
    </div>
  );
}

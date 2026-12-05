// An <h2> that sits on a hairline rule: the Swiss way of starting a new block.
export default function SectionHeading({ id, children, className = '' }) {
  return (
    <h2 id={id} className={`border-t border-ink pt-3 text-xl font-bold tracking-tight ${className}`}>
      {children}
    </h2>
  );
}

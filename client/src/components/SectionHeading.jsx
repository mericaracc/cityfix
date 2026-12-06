// The <h2> that starts a block on a page: plain semibold text, no rule.
export default function SectionHeading({ id, children, className = '' }) {
  return (
    <h2 id={id} className={`text-lg font-semibold tracking-tight ${className}`}>
      {children}
    </h2>
  );
}

// A small gray label above a heading that says what the content is about (e.g. category and district).
export default function Kicker({ children, className = '' }) {
  return <p className={`text-sm font-medium text-muted ${className}`}>{children}</p>;
}

// Newspaper kicker: the small red line above a headline that says what the story is about.
export default function Kicker({ children, className = '' }) {
  return <p className={`micro text-signal ${className}`}>{children}</p>;
}

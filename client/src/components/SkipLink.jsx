// The first thing in the tab order: lets keyboard users jump past the header to <main id="main">.
export default function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only z-50 rounded-lg bg-ink px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
    >
      Skip to content
    </a>
  );
}

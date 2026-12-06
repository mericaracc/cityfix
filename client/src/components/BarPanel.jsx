import SectionHeading from './SectionHeading.jsx';

// A card with a heading and a list of StatBar rows.
export default function BarPanel({ id, title, children }) {
  return (
    <section aria-labelledby={id} className="card p-5">
      <SectionHeading id={id} className="mb-5">
        {title}
      </SectionHeading>
      <ul className="space-y-4">{children}</ul>
    </section>
  );
}

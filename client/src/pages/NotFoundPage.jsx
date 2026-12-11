import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <section className="page-panel">
      <h1>Page not found</h1>
      <Link to="/">Back to the Sarajevo map</Link>
    </section>
  )
}

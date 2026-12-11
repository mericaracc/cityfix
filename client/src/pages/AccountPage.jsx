import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export default function AccountPage() {
  const { user } = useAuth()
  return (
    <section className="page-panel">
      <h1>Hi, {user.name}</h1>
      <p>Your reports will appear here</p>
      <Link className="inline-block" to="/">Explore the map</Link>
    </section>
  )
}

import { Link } from 'react-router-dom'
import { AuthForm } from './SignInPage'

export default function AdminSignInPage() {
  return (
    <section className="page-panel border-t-4 border-t-cyan">
      <p className="inline-block rounded-lg border border-cyan/60 bg-cyan/10 px-2.5 py-0.5 text-[0.9375rem] font-semibold text-cyan">
        Staff portal
      </p>
      <h1>Admin sign in</h1>
      <AuthForm portal="admin" />
      <Link className="inline-block" to="/signin">Resident sign in</Link>
    </section>
  )
}

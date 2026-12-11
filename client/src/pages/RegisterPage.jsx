import { Link } from 'react-router-dom'
import { AuthForm } from './SignInPage'

export default function RegisterPage() {
  return (
    <section className="page-panel">
      <h1>Create a resident account</h1>
      <AuthForm registering />
      <p>Already registered? <Link to="/signin">Sign in</Link></p>
    </section>
  )
}

import { Link } from 'react-router-dom'
import AuthLayout from '../../layouts/AuthLayout.jsx'
import FormField from '../../components/common/FormField.jsx'
import Button from '../../components/common/Button.jsx'

function LoginPage() {
  const handleSubmit = (event) => event.preventDefault()

  return (
    <AuthLayout eyebrow="Welcome back" title="Log in to Bridge" description="Enter your details to continue.">
      <form className="auth-form" onSubmit={handleSubmit}>
        <FormField label="Email address" type="email" name="email" placeholder="you@example.com" autoComplete="email" required />
        <div className="password-label">
          <label>Password</label>
          <a href="#forgot-password">Forgot password?</a>
        </div>
        <FormField label="Password" type="password" name="password" placeholder="Enter your password" autoComplete="current-password" required hideLabel />
        <Button type="submit" className="button--full">Log in</Button>
      </form>
      <p className="auth-switch">New to Bridge? <Link to="/signup">Create an account</Link></p>
    </AuthLayout>
  )
}

export default LoginPage

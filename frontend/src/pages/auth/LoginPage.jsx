import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../../layouts/AuthLayout.jsx'
import FormField from '../../components/common/FormField.jsx'
import Button from '../../components/common/Button.jsx'

function LoginPage() {
  const [feedback, setFeedback] = useState('')
  const handleSubmit = (event) => {
    event.preventDefault()
    setFeedback('This form is a preview. No login was performed because Uplinka is not connected to a backend yet.')
  }

  return (
    <AuthLayout eyebrow="Welcome back" title="Log in to Uplinka" description="Enter your details to continue.">
      <form className="auth-form" onSubmit={handleSubmit}>
        <FormField label="Email address" type="email" name="email" placeholder="you@example.com" autoComplete="email" required />
        <div className="password-label">
          <span>Password</span>
          <button type="button" className="text-button" onClick={() => setFeedback('Password reset will be available after the backend is connected.')}>Forgot password?</button>
        </div>
        <FormField label="Password" type="password" name="password" placeholder="Enter your password" autoComplete="current-password" required hideLabel />
        <Button type="submit" className="button--full">Log in</Button>
      </form>
      {feedback && <p className="form-feedback" role="status" aria-live="polite">{feedback}</p>}
      <p className="auth-switch">New to Uplinka? <Link to="/signup">Create an account</Link></p>
    </AuthLayout>
  )
}

export default LoginPage

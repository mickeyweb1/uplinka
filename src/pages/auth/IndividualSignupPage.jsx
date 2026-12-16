import { Link } from 'react-router-dom'
import AuthLayout from '../../layouts/AuthLayout.jsx'
import FormField from '../../components/common/FormField.jsx'
import SelectField from '../../components/common/SelectField.jsx'
import Button from '../../components/common/Button.jsx'

function IndividualSignupPage() {
  const handleSubmit = (event) => event.preventDefault()

  return (
    <AuthLayout
      eyebrow="Individual account"
      title="Create your individual profile"
      description="One account gives you access to product promotion, paid tasks and job opportunities."
    >
      <form className="auth-form auth-form--grid" onSubmit={handleSubmit}>
        <FormField label="First name" name="firstName" placeholder="First name" required />
        <FormField label="Last name" name="lastName" placeholder="Last name" required />
        <FormField label="Email address" type="email" name="email" placeholder="you@example.com" required />
        <FormField label="Password" type="password" name="password" placeholder="Create a password" autoComplete="new-password" required />
        <FormField label="Phone number" type="tel" name="phone" placeholder="+234" required />
        <SelectField label="Country" name="country" placeholder="Select country" options={['Nigeria']} required />
        <FormField label="State" name="state" placeholder="e.g. Lagos" required />
        <FormField label="City" name="city" placeholder="e.g. Ikeja" required />
        <div className="auth-form__full">
          <FormField label="Skills and interests" name="skills" placeholder="e.g. Social media, customer service, design" required />
        </div>
        <div className="auth-form__actions">
          <Button type="submit" className="button--full">Create individual account</Button>
        </div>
      </form>
      <p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p>
    </AuthLayout>
  )
}

export default IndividualSignupPage

import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../../layouts/AuthLayout.jsx'
import FormField from '../../components/common/FormField.jsx'
import SelectField from '../../components/common/SelectField.jsx'
import Button from '../../components/common/Button.jsx'
import nigerianStates from '../../data/nigerianStates.js'

function IndividualSignupPage() {
  const [submitted, setSubmitted] = useState(false)
  const handleSubmit = (event) => {
    event.preventDefault()
    setSubmitted(true)
  }

  return (
    <AuthLayout
      eyebrow="Individual account"
      title="Create your individual profile"
      description="Use one account to explore product-promotion and other paid opportunities, search for jobs and apply for work."
    >
      <form className="auth-form auth-form--grid" onSubmit={handleSubmit}>
        <FormField label="First name" name="firstName" placeholder="First name" autoComplete="given-name" required />
        <FormField label="Last name" name="lastName" placeholder="Last name" autoComplete="family-name" required />
        <FormField label="Email address" type="email" name="email" placeholder="you@example.com" autoComplete="email" required />
        <FormField label="Password" type="password" name="password" placeholder="At least 8 characters" autoComplete="new-password" minLength={8} required />
        <FormField label="Phone number" type="tel" name="phone" placeholder="+234" autoComplete="tel" required />
        <SelectField label="Country" name="country" placeholder="Select country" options={['Nigeria']} autoComplete="country-name" required />
        <SelectField label="State" name="state" placeholder="Select state or FCT" options={nigerianStates} autoComplete="address-level1" required />
        <FormField label="City" name="city" placeholder="e.g. Ikeja" autoComplete="address-level2" required />
        <div className="auth-form__full">
          <FormField label="Skills and interests (optional)" name="skills" placeholder="e.g. Social media, customer service, design" autoComplete="off" />
          <p className="form-hint">You can add or update these details later.</p>
        </div>
        <div className="auth-form__actions">
          <Button type="submit" className="button--full">Submit individual details</Button>
        </div>
      </form>
      {submitted && <p className="form-feedback" role="status" aria-live="polite">Your details passed browser validation. This is a preview; no individual account has been created because Uplinka is not connected to a backend yet.</p>}
      <p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p>
    </AuthLayout>
  )
}

export default IndividualSignupPage

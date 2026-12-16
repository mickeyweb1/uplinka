import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../../layouts/AuthLayout.jsx'
import FormField from '../../components/common/FormField.jsx'
import SelectField from '../../components/common/SelectField.jsx'
import Button from '../../components/common/Button.jsx'
import nigerianStates from '../../data/nigerianStates.js'

function BusinessSignupPage() {
  const [submitted, setSubmitted] = useState(false)
  const handleSubmit = (event) => {
    event.preventDefault()
    setSubmitted(true)
  }

  return (
    <AuthLayout
      eyebrow="Business account"
      title="Create your business profile"
      description="Tell us the basics. You can add more details later."
    >
      <form className="auth-form auth-form--grid" onSubmit={handleSubmit}>
        <FormField label="Business or organisation name" name="businessName" placeholder="Company name" autoComplete="organization" required />
        <FormField label="Business email" type="email" name="businessEmail" placeholder="business@example.com" autoComplete="work email" required />
        <FormField label="Password" type="password" name="password" placeholder="At least 8 characters" autoComplete="new-password" minLength={8} required />
        <FormField label="Phone number" type="tel" name="phone" placeholder="+234" autoComplete="tel" required />
        <SelectField label="Country" name="country" placeholder="Select country" options={['Nigeria']} autoComplete="country-name" required />
        <SelectField label="State" name="state" placeholder="Select state or FCT" options={nigerianStates} autoComplete="address-level1" required />
        <FormField label="City" name="city" placeholder="e.g. Ikeja" autoComplete="address-level2" required />
        <SelectField label="Industry" name="industry" placeholder="Select industry" options={['Agriculture', 'Education', 'Financial services', 'Health', 'Technology', 'Retail', 'Entertainment', 'Other']} required />
        <SelectField label="Business type" name="businessType" placeholder="Select business type" options={['Sole proprietorship', 'Partnership', 'Limited liability company', 'Organisation', 'Other']} required />
        <div className="auth-form__actions">
          <Button type="submit" className="button--full">Submit business details</Button>
        </div>
      </form>
      {submitted && <p className="form-feedback" role="status" aria-live="polite">Your details passed browser validation. This is a preview; no business account has been created because Uplinka is not connected to a backend yet.</p>}
      <p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p>
    </AuthLayout>
  )
}

export default BusinessSignupPage

import { Link } from 'react-router-dom'
import AuthLayout from '../../layouts/AuthLayout.jsx'
import FormField from '../../components/common/FormField.jsx'
import SelectField from '../../components/common/SelectField.jsx'
import Button from '../../components/common/Button.jsx'

function BusinessSignupPage() {
  const handleSubmit = (event) => event.preventDefault()

  return (
    <AuthLayout
      eyebrow="Business account"
      title="Create your business profile"
      description="Tell us the basics. You can add more details later."
    >
      <form className="auth-form auth-form--grid" onSubmit={handleSubmit}>
        <FormField label="Business or organisation name" name="businessName" placeholder="Company name" required />
        <FormField label="Business email" type="email" name="businessEmail" placeholder="business@example.com" required />
        <FormField label="Password" type="password" name="password" placeholder="Create a password" autoComplete="new-password" required />
        <FormField label="Phone number" type="tel" name="phone" placeholder="+234" required />
        <SelectField label="Country" name="country" placeholder="Select country" options={['Nigeria']} required />
        <FormField label="State" name="state" placeholder="e.g. Lagos" required />
        <FormField label="City" name="city" placeholder="e.g. Ikeja" required />
        <SelectField label="Industry" name="industry" placeholder="Select industry" options={['Agriculture', 'Education', 'Financial services', 'Health', 'Technology', 'Retail', 'Entertainment', 'Other']} required />
        <SelectField label="Business type" name="businessType" placeholder="Select business type" options={['Sole proprietorship', 'Partnership', 'Limited liability company', 'Organisation', 'Other']} required />
        <div className="auth-form__actions">
          <Button type="submit" className="button--full">Create business account</Button>
        </div>
      </form>
      <p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p>
    </AuthLayout>
  )
}

export default BusinessSignupPage

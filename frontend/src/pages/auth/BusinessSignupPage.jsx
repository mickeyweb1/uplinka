import { useState } from 'react'
import { Link } from 'react-router-dom'

import AuthLayout from '../../layouts/AuthLayout.jsx'
import FormField from '../../components/common/FormField.jsx'
import SelectField from '../../components/common/SelectField.jsx'
import Button from '../../components/common/Button.jsx'

import nigerianStates from '../../data/nigerianStates.js'

const industries = [
  'Agriculture',
  'Education',
  'Financial services',
  'Health',
  'Technology',
  'Manufacturing',
  'Retail',
  'Construction',
  'Transportation',
  'Entertainment',
  'Other',
]

const businessTypes = [
  'Sole proprietorship',
  'Partnership',
  'Limited liability company',
  'Non-profit organisation',
  'Other',
]

function BusinessSignupPage() {
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = (event) => {
    event.preventDefault()
    setSubmitted(true)
  }

  return (
    <AuthLayout
      eyebrow="Business account"
      title="Create your business account"
      description="Set up your business account. You can complete your business profile later."
    >
      <form className="auth-form" onSubmit={handleSubmit}>

        {/* ACCOUNT DETAILS */}

        <fieldset className="form-section">
          <legend>Account details</legend>

          <p className="form-section__hint">
            These details are required to get started.
          </p>

          <div className="form-section__grid">
            <FormField
              label="Business or organisation name"
              name="businessName"
              placeholder="Enter business name"
              autoComplete="organization"
              required
            />

            <FormField
              label="Business email"
              type="email"
              name="businessEmail"
              placeholder="business@example.com"
              autoComplete="email"
              required
            />

            <FormField
              label="Password"
              type="password"
              name="password"
              placeholder="At least 8 characters"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </div>
        </fieldset>

        {/* BUSINESS PROFILE */}

        <fieldset className="form-section">
          <legend>
            Business information
            <span className="form-section__optional">
              Optional
            </span>
          </legend>

          <p className="form-section__hint">
            Add these details now or complete them after registration.
          </p>

          <div className="form-section__grid">
            <FormField
              label="Phone number"
              type="tel"
              name="phone"
              placeholder="+234..."
              autoComplete="tel"
            />

            <SelectField
              label="Country"
              name="country"
              defaultValue="Nigeria"
              options={['Nigeria']}
            />

            <SelectField
              label="State"
              name="state"
              placeholder="Select state"
              options={nigerianStates}
            />

            <FormField
              label="City"
              name="city"
              placeholder="e.g. Ikeja"
              autoComplete="address-level2"
            />

            <SelectField
              label="Industry"
              name="industry"
              placeholder="Select industry"
              options={industries}
            />

            <SelectField
              label="Business type"
              name="businessType"
              placeholder="Select business type"
              options={businessTypes}
            />
          </div>
        </fieldset>

        <div className="auth-form__actions">
          <Button type="submit" className="button--full">
            Create business account
          </Button>
        </div>
      </form>

      {submitted && (
        <p className="form-feedback" role="status" aria-live="polite">
          Your required details passed browser validation.
          Account creation will become available when the backend
          is connected. Your information has not been saved.
        </p>
      )}

      <p className="auth-switch">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </AuthLayout>
  )
}

export default BusinessSignupPage

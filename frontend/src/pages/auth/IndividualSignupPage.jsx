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
      title="Create your account"
      description="One account gives you access to product promotion, paid tasks and job opportunities."
    >
      <form className="auth-form" onSubmit={handleSubmit}>

        {/* ACCOUNT DETAILS */}

        <fieldset className="form-section">
          <legend>Personal details</legend>

          <p className="form-section__hint">
            Enter the basic information needed to create your account.
          </p>

          <div className="form-section__grid">
            <FormField
              label="First name"
              name="firstName"
              placeholder="First name"
              autoComplete="given-name"
              required
            />

            <FormField
              label="Last name"
              name="lastName"
              placeholder="Last name"
              autoComplete="family-name"
              required
            />

            <FormField
              label="Email address"
              type="email"
              name="email"
              placeholder="you@example.com"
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

        {/* PROFILE DETAILS */}

        <fieldset className="form-section">
          <legend>
            Profile information
            <span className="form-section__optional">
              Optional
            </span>
          </legend>

          <p className="form-section__hint">
            These details help businesses and employers understand
            your interests and location.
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
              placeholder="e.g. Ota"
              autoComplete="address-level2"
            />

            <FormField
              label="Skills and interests"
              name="skills"
              placeholder="e.g. Marketing, design, programming"
            />
          </div>
        </fieldset>

        <div className="auth-form__actions">
          <Button type="submit" className="button--full">
            Create individual account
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

export default IndividualSignupPage

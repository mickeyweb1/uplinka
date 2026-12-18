import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import AuthLayout from "../../layouts/AuthLayout.jsx";
import FormField from "../../components/common/FormField.jsx";
import SelectField from "../../components/common/SelectField.jsx";
import Button from "../../components/common/Button.jsx";

import nigerianStates from "../../data/nigerianStates.js";
import { useAuth } from "../../context/AuthContext.jsx";

const industries = [
  "Agriculture",
  "Education",
  "Financial services",
  "Health",
  "Technology",
  "Manufacturing",
  "Retail",
  "Construction",
  "Transportation",
  "Entertainment",
  "Other",
];

const businessTypes = [
  "Sole proprietorship",
  "Partnership",
  "Limited liability company",
  "Non-profit organisation",
  "Other",
];

function BusinessSignupPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setLoading(true);

    const form = new FormData(event.currentTarget);

    try {
      await register({
        name: form.get("businessName"),
        email: form.get("businessEmail"),
        password: form.get("password"),
        accountType: "business",

        profile: {
          phone: form.get("phone"),
          state: form.get("state"),
          city: form.get("city"),
        },

        businessProfile: {
          industry: form.get("industry"),
          businessType: form.get("businessType"),
        },
      });

      navigate("/dashboard/business", { replace: true });
    } catch (err) {
      setError(err.message || "Unable to create your account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Business account"
      title="Create your business account"
      description="Set up your business account and start building opportunities on Uplinka."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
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

        <fieldset className="form-section">
          <legend>
            Business information
            <span className="form-section__optional">Optional</span>
          </legend>

          <p className="form-section__hint">
            You can complete these details now or update them later.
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
              options={["Nigeria"]}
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

        {error && (
          <p className="auth-form-error" role="alert">
            {error}
          </p>
        )}

        <div className="auth-form__actions">
          <Button
            type="submit"
            className="button--full"
            disabled={loading}
          >
            {loading ? "Creating account..." : "Create business account"}
          </Button>
        </div>
      </form>

      <p className="auth-switch">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </AuthLayout>
  );
}

export default BusinessSignupPage;
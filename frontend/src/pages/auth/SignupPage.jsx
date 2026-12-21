import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import AuthLayout from "../../layouts/AuthLayout.jsx";
import FormField from "../../components/common/FormField.jsx";
import SelectField from "../../components/common/SelectField.jsx";
import Button from "../../components/common/Button.jsx";

import nigerianStates from "../../data/nigerianStates.js";
import { useAuth } from "../../context/AuthContext.jsx";

function SignupPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setLoading(true);

    const form = new FormData(event.currentTarget);

    const firstName = form.get("firstName")?.trim();
    const lastName = form.get("lastName")?.trim();

    try {
      const account = await register({
        name: `${firstName} ${lastName}`.trim(),
        email: form.get("email"),
        password: form.get("password"),

        profile: {
          phone: form.get("phone"),
          state: form.get("state"),
          city: form.get("city"),
          skills: form.get("skills"),
        },
      });

      const destination =
        account.activeWorkspace?.type === "business"
          ? "/dashboard/business"
          : "/dashboard/individual";

      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || "Unable to create your account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Join Uplinka"
      title="One account. More opportunities."
      description="Create your Uplinka account and access opportunities, business tools, promotions, services and more."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <fieldset className="form-section">
          <legend>Account details</legend>

          <p className="form-section__hint">
            Create your personal Uplinka identity.
            You can add business workspaces later.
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

        <fieldset className="form-section">
          <legend>
            Profile information
            <span className="form-section__optional">
              Optional
            </span>
          </legend>

          <p className="form-section__hint">
            You can update these details later.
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
              placeholder="e.g. Lagos"
              autoComplete="address-level2"
            />

            <FormField
              label="Skills and interests"
              name="skills"
              placeholder="e.g. Marketing, design, programming"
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
            {loading ? "Creating account..." : "Create account"}
          </Button>
        </div>
      </form>

      <p className="auth-switch">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </AuthLayout>
  );
}

export default SignupPage;
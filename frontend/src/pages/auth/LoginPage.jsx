import { useEffect, useState } from "react";

import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";

import AuthLayout from "../../layouts/AuthLayout.jsx";
import FormField from "../../components/common/FormField.jsx";
import Button from "../../components/common/Button.jsx";

import { useAuth } from "../../context/AuthContext.jsx";

function LoginPage() {
  const { login, user, status, activeWorkspace } = useAuth();
  
  const navigate = useNavigate();
  const location = useLocation();

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const destinationFor = (workspaceType) =>
  workspaceType === "business"
    ? "/dashboard/business"
    : "/dashboard/individual";
    
  useEffect(() => {
    if (status === "ready" && user) {
      navigate(
  destinationFor(
    activeWorkspace?.type ||
    (user.accountType === "business" ? "business" : "personal")
  ),
  { replace: true }
);
          }
  }, [status, user, activeWorkspace, navigate]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setLoading(true);

    const form = new FormData(event.currentTarget);

    try {
      const account = await login({
        email: form.get("email"),
        password: form.get("password"),
      });

      const destination =
        location.state?.from?.pathname ||
        destinationFor(
  account.activeWorkspace?.type ||
  (account.accountType === "business" ? "business" : "personal")
);

      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || "Unable to log in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Welcome back"
      title="Log in to Uplinka"
      description="Enter your details to continue."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <FormField
          label="Email address"
          type="email"
          name="email"
          placeholder="you@example.com"
          autoComplete="username"
          required
        />

        <FormField
          label="Password"
          type="password"
          name="password"
          placeholder="Enter your password"
          autoComplete="current-password"
          required
        />

        {error && (
          <p className="auth-form-error" role="alert">
            {error}
          </p>
        )}

        <Button
          type="submit"
          className="button--full"
          disabled={loading}
        >
          {loading ? "Logging in..." : "Log in"}
        </Button>
      </form>

      <p className="auth-switch">
        New to Uplinka? <Link to="/signup">Create an account</Link>
      </p>
    </AuthLayout>
  );
}

export default LoginPage;
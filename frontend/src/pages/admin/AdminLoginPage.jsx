import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ShieldCheck, LoaderCircle, LockKeyhole } from "lucide-react";

import AuthLayout from "../../layouts/AuthLayout.jsx";
import FormField from "../../components/common/FormField.jsx";
import Button from "../../components/common/Button.jsx";

import { useAdminAuth } from "../../context/AdminAuthContext.jsx";

function AdminLoginPage() {
  const { login, admin, status } = useAdminAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // If an administrator is already logged in, skip the login page.
  useEffect(() => {
    if (status === "ready" && admin) {
      navigate("/admin", { replace: true });
    }
  }, [status, admin, navigate]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");

    if (!email.trim() || !password) {
      setError("Enter your email address and password.");
      return;
    }

    setIsSubmitting(true);

    try {
      await login({
        email: email.trim().toLowerCase(),
        password,
      });

      const destination =
        location.state?.from?.pathname || "/admin";

      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Administrator access"
      title="Welcome back, Admin"
      description="Sign in to manage the Uplinka platform."
    >
      <div className="admin-login-intro">
        <div className="admin-login-icon">
          <ShieldCheck size={25} />
        </div>

        <div>
          <strong>Uplinka Control Centre</strong>
          <span>Secure administrator login</span>
        </div>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        <FormField
          label="Administrator email"
          type="email"
          name="email"
          placeholder="admin@example.com"
          autoComplete="username"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />

        <FormField
          label="Password"
          type="password"
          name="password"
          placeholder="Enter your password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />

        {error && (
          <div className="admin-login-error" role="alert">
            {error}
          </div>
        )}

        <Button
          type="submit"
          className="button--full admin-login-submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <LoaderCircle size={18} className="admin-login-spinner" />
              Signing in...
            </>
          ) : (
            <>
              <LockKeyhole size={17} />
              Access Admin Dashboard
            </>
          )}
        </Button>
      </form>

      <div className="admin-login-security">
        <ShieldCheck size={16} />
        <span>
          This area is restricted to authorised Uplinka administrators.
        </span>
      </div>

      <p className="admin-login-back">
        <Link to="/">← Return to Uplinka website</Link>
      </p>
    </AuthLayout>
  );
}

export default AdminLoginPage;
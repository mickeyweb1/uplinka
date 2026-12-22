import { useEffect, useState } from "react";
import { CheckCircle2, Clock3, ShieldCheck, XCircle } from "lucide-react";

import { apiRequest } from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";

const businessTypes = [
  "Sole proprietorship",
  "Partnership",
  "Limited liability company",
  "Non-profit organisation",
  "Other",
];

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
  "Fashion",
  "Food and beverages",
  "Other",
];

function SellerApplicationPage() {
  const { user, activeWorkspace } = useAuth();

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
const [description, setDescription] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadApplication = async () => {

      setLoading(true);
setApplication(null);
setError("");
      setLoadError("");

      try {
        const result = await apiRequest(
          "/api/seller-applications/me"
        );

        if (!cancelled) {
          setApplication(result.application);
setDescription(result.application?.description || "");
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err.message || "Unable to load your application.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadApplication();

    return () => {
      cancelled = true;
    };
  }, [activeWorkspace?.id]);

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setNotice("");
    setSubmitting(true);

    const form = new FormData(event.currentTarget);

    const details = Object.fromEntries(form.entries());

    try {
      const result = await apiRequest(
        "/api/seller-applications",
        {
          method: "POST",
          body: JSON.stringify(details),
        }
      );

      setApplication(result.application);
      setNotice(result.message || "Application submitted successfully.");
    } catch (err) {
      setError(err.message || "Unable to submit your application.");
    } finally {
      setSubmitting(false);
    }
  }

  function formatDate(date) {
    if (!date) return "Not available";

    return new Intl.DateTimeFormat("en-NG", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(date));
  }

  if (loading) {
    return (
      <section className="seller-application-page">
        <p>Loading seller application...</p>
      </section>
    );
  }

 if (loadError && !application) {
    return (
      <section className="seller-application-page">
        <div className="seller-application-alert seller-application-alert--error">
          {error}
        </div>
      </section>
    );
  }

  const status = application?.status;

  const isPending = status === "pending";
  const isApproved = status === "approved";
  const isRejected = status === "rejected";

  return (
    <section className="seller-application-page">
      <div className="seller-application-heading">
        <p className="dashboard-eyebrow">BUSINESS VERIFICATION</p>

        <h2>Become an approved Uplinka seller</h2>

        <p>
          Submit your business information for review. Once approved,
          your business can move towards listing products on the
          Uplinka Marketplace.
        </p>
      </div>

      {notice && (
        <div className="seller-application-alert seller-application-alert--success">
          <CheckCircle2 size={19} />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="seller-application-alert seller-application-alert--error">
          {error}
        </div>
      )}

      {isPending && (
        <div className="seller-application-status">
          <Clock3 size={26} />

          <div>
            <strong>Application awaiting review</strong>
            <p>
              Your application was submitted on{" "}
              {formatDate(application.submittedAt)}.
              Our administration team will review the information.
            </p>
          </div>

          <span className="admin-status admin-status--pending">
            Pending
          </span>
        </div>
      )}

      {isApproved && (
        <div className="seller-application-status seller-application-status--approved">
          <CheckCircle2 size={27} />

          <div>
            <strong>Your business has been approved!</strong>
            <p>
              Your business is now approved as a Uplinka seller.
              You can proceed with the seller features when they become available.
            </p>
          </div>

          <span className="admin-status admin-status--approved">
            Approved
          </span>
        </div>
      )}

      {isRejected && (
        <div className="seller-application-status seller-application-status--rejected">
          <XCircle size={27} />

          <div>
            <strong>Your previous application was not approved.</strong>
            <p>{application.reviewNote || "Please update your details and try again."}</p>
            <small>
              Reviewed on {formatDate(application.reviewedAt)}
            </small>
          </div>

          <span className="admin-status admin-status--rejected">
            Rejected
          </span>
        </div>
      )}

      {!isPending && !isApproved && (
        <div className="seller-application-panel">
          <div className="seller-application-panel__heading">
            <h2>
  Verify {activeWorkspace?.name || "your business"}
</h2>
            <ShieldCheck size={23} />

            <div>
              <h3>
                {isRejected ? "Update your application" : "Business information"}
              </h3>

              <p>
                Provide accurate information about your business.
              </p>
            </div>
          </div>

          <form
            className="seller-application-form"
            onSubmit={handleSubmit}
          >
            <div className="seller-application-grid">
            
              <label className="seller-application-field">
                <span>Business name *</span>
                <input
                  name="businessName"
                  defaultValue={
  application?.businessName ||
  activeWorkspace?.businessProfile?.businessName ||
  activeWorkspace?.name ||
  user?.name ||
  ""
}
                  required
                  maxLength={150}
                />
              </label>

              <label className="seller-application-field">
                <span>Business type *</span>
                <select
                  name="businessType"
                  defaultValue={application?.businessType || ""}
                  required
                >
                  <option value="">Select business type</option>
                  {businessTypes.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </label>

              <label className="seller-application-field">
                <span>Industry *</span>
                <select
                  name="industry"
                  defaultValue={application?.industry || ""}
                  required
                >
                  <option value="">Select industry</option>
                  {industries.map((industry) => (
                    <option key={industry} value={industry}>{industry}</option>
                  ))}
                </select>
              </label>

              <label className="seller-application-field">
                <span>Business phone number *</span>
                <input
                  name="phone"
                  type="tel"
                  defaultValue={application?.phone || ""}
                  placeholder="+234..."
                  required
                  maxLength={30}
                />
              </label>

              <label className="seller-application-field">
                <span>State *</span>
                <input
                  name="state"
                  defaultValue={application?.state || ""}
                  placeholder="e.g. Lagos"
                  required
                  maxLength={80}
                />
              </label>

              <label className="seller-application-field">
                <span>City *</span>
                <input
                  name="city"
                  defaultValue={application?.city || ""}
                  placeholder="e.g. Ikeja"
                  required
                  maxLength={80}
                />
              </label>

              <label className="seller-application-field">
                <span>Business website</span>
                <input
                  name="website"
                  type="url"
                  defaultValue={application?.website || ""}
                  placeholder="https://example.com"
                />
              </label>

              <label className="seller-application-field">
                <span>Social media link</span>
                <input
                  name="socialLink"
                  type="url"
                  defaultValue={application?.socialLink || ""}
                  placeholder="https://instagram.com/yourbusiness"
                />
              </label>

              <label className="seller-application-field seller-application-field--full">
                <span>Business registration number (optional)</span>
                <input
                  name="registrationNumber"
                  defaultValue={application?.registrationNumber || ""}
                  placeholder="Enter registration number, if applicable"
                  maxLength={100}
                />
              </label>

              <label className="seller-application-field seller-application-field--full">
  <span>Describe your business *</span>

  <textarea
    name="description"
    value={description}
    onChange={(event) => {
      setDescription(event.target.value);
      setError("");
    }}
    placeholder="Explain what your business does, the products or services you offer, and who your customers are."
    rows={6}
    minLength={30}
    maxLength={1500}
    required
    aria-describedby="seller-description-count"
  />

  <small
    id="seller-description-count"
    className={`seller-application-description-count ${
      description.trim().length >= 30 ? "is-valid" : ""
    }`}
  >
    {description.trim().length}/30 characters minimum
  </small>
</label>
            </div>

            <div className="seller-application-information">
              <ShieldCheck size={18} />

              <p>
                Submit accurate details. Your information will be
                reviewed by Uplinka administrators before seller
                approval is granted.
              </p>
            </div>

            <button
              type="submit"
              className="seller-application-submit"
              disabled={submitting || description.trim().length < 30}
            >
              {submitting
                ? "Submitting application..."
                : isRejected
                  ? "Resubmit application"
                  : "Submit seller application"}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}

export default SellerApplicationPage;

import { useEffect, useState } from "react";

import {
  Store,
  Save,
  Globe,
  ShieldCheck,
  MapPin,
} from "lucide-react";

import { apiRequest } from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";

const emptyProfile = {
  businessName: "",
  tagline: "",
  industry: "",
  businessType: "",
  description: "",
  phone: "",
  whatsappNumber: "",
  contactEmail: "",
  state: "",
  city: "",
  website: "",
  socialLink: "",
  logoUrl: "",
  coverImageUrl: "",
  storeSlug: "",
};

function BusinessProfilePage() {
  const { activeWorkspace, refreshWorkspaces } = useAuth();

  const [profile, setProfile] = useState(emptyProfile);

  const [verification, setVerification] = useState({
    status: "not_submitted",
    reviewNote: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const storefrontUrl = profile.storeSlug
  ? `${window.location.origin}/store/${encodeURIComponent(profile.storeSlug)}`
  : "";

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      if (!activeWorkspace?.id) return;

      setLoading(true);
      setError("");
      setNotice("");

      try {
        const result = await apiRequest(
          "/api/business/profile"
        );

        if (!cancelled) {
          setProfile({
            ...emptyProfile,
            ...result.profile,
            storeSlug: result.storeSlug || "",
          });

          setVerification(
            result.verification || {
              status: "not_submitted",
              reviewNote: "",
            }
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message || "Unable to load business profile."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [activeWorkspace?.id]);

  function updateField(event) {
    const { name, value } = event.target;

    setProfile((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setNotice("");
    setSaving(true);

    try {
      const result = await apiRequest(
        "/api/business/profile",
        {
          method: "PATCH",
          body: JSON.stringify(profile),
        }
      );

      setProfile((current) => ({
        ...current,
        ...result.profile,
        storeSlug: result.storeSlug || "",
      }));

      // Update the workspace switcher with the new workspace name.
      try {
        await refreshWorkspaces();
      } catch (refreshError) {
        console.error("Workspace refresh failed:", refreshError);
      }

      setNotice(
        result.message || "Business profile updated successfully."
      );
    } catch (err) {
      setError(
        err.message || "Unable to update business profile."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <section className="business-profile-page">
        <p>Loading business profile...</p>
      </section>
    );
  }

  if (error && !profile.businessName) {
    return (
      <section className="business-profile-page">
        <div className="business-profile-alert business-profile-alert--error">
          {error}
        </div>
      </section>
    );
  }

  return (
    <section className="business-profile-page">

      <div className="business-profile-heading">
        <div>
          <p className="dashboard-eyebrow">
            BUSINESS WORKSPACE
          </p>

          <h2>Business profile</h2>

          <p>
            Manage your business identity and the information
            customers will see on your storefront.
          </p>
        </div>

        <div className="business-profile-heading__icon">
          <Store size={27} />
        </div>
      </div>

      {/* VERIFICATION STATUS */}

      <div className={`business-profile-verification business-profile-verification--${verification.status}`}>
        <ShieldCheck size={22} />

        <div>
          <strong>
            {verification.status === "approved"
              ? "Verified business"
              : verification.status === "pending"
                ? "Verification pending"
                : verification.status === "rejected"
                  ? "Verification not approved"
                  : "Business not verified"}
          </strong>

          <p>
            {verification.status === "approved"
              ? "Your business has been approved by Uplinka."
              : verification.status === "pending"
                ? "Your seller application is currently being reviewed."
                : verification.status === "rejected"
                  ? verification.reviewNote || "Review your seller application and make the necessary changes."
                  : "Submit your seller verification application to become an approved Uplinka seller."}
          </p>
        </div>
      </div>

      {notice && (
        <div className="business-profile-alert business-profile-alert--success">
          {notice}
        </div>
      )}

      {error && (
        <div className="business-profile-alert business-profile-alert--error">
          {error}
        </div>
      )}

      <form
        className="business-profile-form"
        onSubmit={handleSubmit}
      >

        {/* BUSINESS IDENTITY */}

        <div className="business-profile-card">

          <div className="business-profile-card__heading">
            <Store size={20} />

            <div>
              <h3>Business identity</h3>
              <p>Basic information about your business.</p>
            </div>
          </div>

          <div className="business-profile-grid">

            <label>
              Business name *
              <input
                name="businessName"
                value={profile.businessName}
                onChange={updateField}
                maxLength={150}
                required
              />
            </label>

            <label>
              Industry
              <input
                name="industry"
                value={profile.industry}
                onChange={updateField}
                placeholder="e.g. Technology"
                maxLength={100}
              />
            </label>

            <label>
              Business type
              <input
                name="businessType"
                value={profile.businessType}
                onChange={updateField}
                placeholder="e.g. Retail"
                maxLength={100}
              />
            </label>

            <label>
              Tagline
              <input
                name="tagline"
                value={profile.tagline}
                onChange={updateField}
                placeholder="A short description of your brand"
                maxLength={160}
              />
            </label>

            <label className="business-profile-field--full">
              Business description

              <textarea
                name="description"
                value={profile.description}
                onChange={updateField}
                rows={5}
                maxLength={1500}
                placeholder="Tell customers about your business..."
              />
            </label>

          </div>
        </div>

        {/* CONTACT INFORMATION */}

        <div className="business-profile-card">

          <div className="business-profile-card__heading">
            <MapPin size={20} />

            <div>
              <h3>Contact information</h3>
              <p>How customers can reach your business.</p>
            </div>
          </div>

          <div className="business-profile-grid">

            <label>
              Phone number
              <input
                name="phone"
                value={profile.phone}
                onChange={updateField}
                placeholder="+234..."
              />
            </label>

            <label>
              WhatsApp number
              <input
                name="whatsappNumber"
                value={profile.whatsappNumber}
                onChange={updateField}
                placeholder="+234..."
              />
            </label>

            <label>
              Business email
              <input
                name="contactEmail"
                type="email"
                value={profile.contactEmail}
                onChange={updateField}
                placeholder="business@example.com"
              />
            </label>

            <label>
              State
              <input
                name="state"
                value={profile.state}
                onChange={updateField}
                placeholder="e.g. Lagos"
              />
            </label>

            <label>
              City
              <input
                name="city"
                value={profile.city}
                onChange={updateField}
                placeholder="e.g. Ikeja"
              />
            </label>

          </div>
        </div>

        {/* ONLINE PRESENCE */}

        <div className="business-profile-card">

          <div className="business-profile-card__heading">
            <Globe size={20} />

            <div>
              <h3>Online presence</h3>
              <p>Your website and social media accounts.</p>
            </div>
          </div>

          <div className="business-profile-grid">

            <label>
              Website
              <input
                name="website"
                type="url"
                value={profile.website}
                onChange={updateField}
                placeholder="https://example.com"
              />
            </label>

            <label>
              Social media
              <input
                name="socialLink"
                type="url"
                value={profile.socialLink}
                onChange={updateField}
                placeholder="https://instagram.com/yourbusiness"
              />
            </label>

            <label>
              Business logo URL
              <input
                name="logoUrl"
                type="url"
                value={profile.logoUrl}
                onChange={updateField}
                placeholder="https://..."
              />
            </label>

            <label>
              Cover image URL
              <input
                name="coverImageUrl"
                type="url"
                value={profile.coverImageUrl}
                onChange={updateField}
                placeholder="https://..."
              />
            </label>

          </div>
        </div>

        {/* STOREFRONT ADDRESS */}

        <div className="business-profile-card">

          <div className="business-profile-card__heading">
            <Globe size={20} />

            <div>
              <h3>Storefront address</h3>
              <p>Your unique public business URL.</p>
            </div>
          </div>

          <label className="business-profile-slug">
            Store name

            <div>
              <span>{window.location.host}/store/</span>

              <input
                name="storeSlug"
                value={profile.storeSlug}
                onChange={updateField}
                placeholder="your-business"
                maxLength={50}
              />
            </div>
          </label>

          {storefrontUrl && (
  <a
    href={storefrontUrl}
    target="_blank"
    rel="noopener noreferrer"
    className="business-profile-store-link"
  >
    Open public storefront
  </a>
)}

          <small className="business-profile-hint">
            Use lowercase letters, numbers and hyphens.
            Your address must be unique.
          </small>

        </div>

        <div className="business-profile-actions">

          <button
            type="submit"
            disabled={saving}
          >
            <Save size={17} />

            {saving ? "Saving changes..." : "Save business profile"}
          </button>

        </div>

      </form>
    </section>
  );
}

export default BusinessProfilePage;
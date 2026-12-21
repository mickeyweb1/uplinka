import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ChevronDown,
  Check,
  Plus,
  Building2,
  UserRound,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext.jsx";

function WorkspaceSwitcher() {
  const {
    workspaces,
    activeWorkspace,
    switchWorkspace,
    createBusinessWorkspace,
  } = useAuth();

  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [industry, setIndustry] = useState("");
  const [businessType, setBusinessType] = useState("");

  const goToWorkspace = (type) => {
    navigate(
      type === "business"
        ? "/dashboard/business"
        : "/dashboard/individual"
    );
  };

  const handleSwitch = async (workspace) => {
    if (workspace.id === activeWorkspace?.id) {
      setOpen(false);
      return;
    }

    setError("");
    setLoading(true);

    try {
      const selectedWorkspace = await switchWorkspace(workspace.id);

      setOpen(false);
      goToWorkspace(selectedWorkspace.type);
    } catch (err) {
      setError(err.message || "Unable to switch workspace.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (event) => {
    event.preventDefault();

    setError("");

    if (!name.trim()) {
      setError("Enter a business workspace name.");
      return;
    }

    setLoading(true);

    try {
      const workspace = await createBusinessWorkspace({
        name: name.trim(),

        businessProfile: {
          industry: industry.trim(),
          businessType: businessType.trim(),
        },
      });

      setName("");
      setIndustry("");
      setBusinessType("");

      setShowCreate(false);
      setOpen(false);

      goToWorkspace(workspace.type);
    } catch (err) {
      setError(err.message || "Unable to create workspace.");
    } finally {
      setLoading(false);
    }
  };

  const ActiveIcon =
    activeWorkspace?.type === "business"
      ? Building2
      : UserRound;

  return (
    <div className="workspace-switcher">
      <button
        type="button"
        className="workspace-switcher__trigger"
        onClick={() => {
          setOpen((current) => !current);
          setShowCreate(false);
          setError("");
        }}
        aria-expanded={open}
        aria-label="Switch workspace"
      >
        <span className="workspace-switcher__icon">
          <ActiveIcon size={18} />
        </span>

        <span className="workspace-switcher__name">
          {activeWorkspace?.name || "My workspace"}
        </span>

        <ChevronDown size={16} />
      </button>

      {open && (
        <div className="workspace-switcher__menu">
          <p className="workspace-switcher__heading">
            YOUR WORKSPACES
          </p>

          {workspaces.map((workspace) => {
            const Icon =
              workspace.type === "business"
                ? Building2
                : UserRound;

            const isActive =
              workspace.id === activeWorkspace?.id;

            return (
              <button
                key={workspace.id}
                type="button"
                className={`workspace-switcher__option ${
                  isActive
                    ? "workspace-switcher__option--active"
                    : ""
                }`}
                onClick={() => handleSwitch(workspace)}
                disabled={loading}
              >
                <Icon size={18} />

                <span>
                  <strong>{workspace.name}</strong>
                  <small>
                    {workspace.type === "business"
                      ? "Business workspace"
                      : "Personal workspace"}
                  </small>
                </span>

                {isActive && <Check size={17} />}
              </button>
            );
          })}

          {!showCreate ? (
            <button
              type="button"
              className="workspace-switcher__create"
              onClick={() => {
                setShowCreate(true);
                setError("");
              }}
            >
              <Plus size={18} />
              Create business workspace
            </button>
          ) : (
            <form
              className="workspace-switcher__form"
              onSubmit={handleCreate}
            >
              <h3>New business workspace</h3>

              <label>
                Business name
                <input
                  value={name}
                  onChange={(event) =>
                    setName(event.target.value)
                  }
                  placeholder="e.g. My Company"
                  maxLength={120}
                  required
                />
              </label>

              <label>
                Industry
                <input
                  value={industry}
                  onChange={(event) =>
                    setIndustry(event.target.value)
                  }
                  placeholder="e.g. Technology"
                  maxLength={100}
                />
              </label>

              <label>
                Business type
                <input
                  value={businessType}
                  onChange={(event) =>
                    setBusinessType(event.target.value)
                  }
                  placeholder="e.g. Retail"
                  maxLength={100}
                />
              </label>

              {error && (
                <p className="workspace-switcher__error">
                  {error}
                </p>
              )}

              <div className="workspace-switcher__form-actions">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  disabled={loading}
                >
                  Cancel
                </button>

                <button type="submit" disabled={loading}>
                  {loading ? "Creating..." : "Create"}
                </button>
              </div>
            </form>
          )}

          {error && !showCreate && (
            <p className="workspace-switcher__error">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default WorkspaceSwitcher;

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

  const [switchingWorkspaceId, setSwitchingWorkspaceId] =
    useState(null);

  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [industry, setIndustry] = useState("");
  const [businessType, setBusinessType] = useState("");

  const busy = Boolean(switchingWorkspaceId) || creating;

  const goToWorkspace = (type) => {
    navigate(
      type === "business"
        ? "/dashboard/business"
        : "/dashboard/individual"
    );
  };

  const handleSwitch = async (workspace) => {
    if (busy) return;

    if (workspace.id === activeWorkspace?.id) {
      setOpen(false);
      return;
    }

    setError("");
    setSwitchingWorkspaceId(workspace.id);

    try {
      const selectedWorkspace = await switchWorkspace(workspace.id);

      setOpen(false);
      goToWorkspace(selectedWorkspace.type);
    } catch (err) {
      setError(err.message || "Unable to switch workspace.");
    } finally {
      setSwitchingWorkspaceId(null);
    }
  };

  const handleCreate = async (event) => {
    event.preventDefault();

    if (busy) return;

    setError("");

    if (!name.trim()) {
      setError("Enter a business workspace name.");
      return;
    }

    setCreating(true);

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
      setCreating(false);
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
        className={`workspace-switcher__trigger ${
          busy ? "workspace-switcher__trigger--busy" : ""
        }`}
        onClick={() => {
          if (busy) return;

          setOpen((current) => !current);
          setShowCreate(false);
          setError("");
        }}
        disabled={busy}
        aria-expanded={open}
        aria-busy={busy}
      >
        {busy ? (
          <>
            <span className="workspace-switcher__spinner" />
            <span className="workspace-switcher__name">
              {creating
                ? "Creating workspace..."
                : "Switching workspace..."}
            </span>
          </>
        ) : (
          <>
            <span className="workspace-switcher__icon">
              <ActiveIcon size={18} />
            </span>

            <span className="workspace-switcher__name">
              {activeWorkspace?.name || "My workspace"}
            </span>

            <ChevronDown size={16} />
          </>
        )}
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

            const isSwitching =
              workspace.id === switchingWorkspaceId;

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
                disabled={busy}
                aria-busy={isSwitching}
              >
                <Icon size={18} />

                <span>
                  <strong>{workspace.name}</strong>

                  <small>
                    {isSwitching
                      ? "Switching workspace..."
                      : workspace.type === "business"
                        ? "Business workspace"
                        : "Personal workspace"}
                  </small>
                </span>

                {isSwitching ? (
                  <span className="workspace-switcher__spinner" />
                ) : isActive ? (
                  <Check size={17} />
                ) : null}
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
              disabled={busy}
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
                  onChange={(event) => setName(event.target.value)}
                  placeholder="e.g. My Company"
                  maxLength={120}
                  required
                  disabled={creating}
                />
              </label>

              <label>
                Industry
                <input
                  value={industry}
                  onChange={(event) => setIndustry(event.target.value)}
                  placeholder="e.g. Technology"
                  maxLength={100}
                  disabled={creating}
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
                  disabled={creating}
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
                  disabled={creating}
                >
                  Cancel
                </button>

                <button type="submit" disabled={creating}>
                  {creating ? "Creating..." : "Create"}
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
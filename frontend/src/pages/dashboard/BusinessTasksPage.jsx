import { useEffect, useState } from "react";
import {
  ClipboardList,
  Plus,
  Wallet,
  Clock,
  CheckCircle2,
  XCircle,
  Users,
  CalendarDays,
  FileText,
  ExternalLink,
  LoaderCircle,
} from "lucide-react";

import {
  getBusinessTasks,
  getBusinessTaskSubmissions,
  createBusinessTask,
  reviewBusinessTaskSubmission,
} from "../../data/tasks.js";

import "../../styles/business-tasks.css";

const emptyForm = {
  title: "",
  description: "",
  instructions: "",
  reward: "",
  slots: "",
  deadline: "",
};

function formatNaira(value) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) return "Not available";

  return new Date(value).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getDeadlineMinimum() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());

  return date.toISOString().slice(0, 16);
}

function BusinessTasksPage() {
  const [activeTab, setActiveTab] = useState("tasks");

  const [tasks, setTasks] = useState([]);
  const [submissions, setSubmissions] = useState([]);

  const [form, setForm] = useState({ ...emptyForm });

  const [isLoadingTasks, setIsLoadingTasks] = useState(true);
  const [isLoadingSubmissions, setIsLoadingSubmissions] = useState(true);

  const [isCreating, setIsCreating] = useState(false);
  const [reviewingId, setReviewingId] = useState(null);

  const [taskError, setTaskError] = useState("");
  const [submissionError, setSubmissionError] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadTasks() {
    setIsLoadingTasks(true);
    setTaskError("");

    try {
      const result = await getBusinessTasks();
      setTasks(Array.isArray(result) ? result : []);
    } catch (err) {
      setTaskError(err.message || "Unable to load your tasks.");
    } finally {
      setIsLoadingTasks(false);
    }
  }

  async function loadSubmissions() {
    setIsLoadingSubmissions(true);
    setSubmissionError("");

    try {
      const result = await getBusinessTaskSubmissions();

      setSubmissions(
        Array.isArray(result) ? result : []
      );
    } catch (err) {
      setSubmissionError(
        err.message || "Unable to load task submissions."
      );
    } finally {
      setIsLoadingSubmissions(false);
    }
  }

  useEffect(() => {
    loadTasks();
    loadSubmissions();
  }, []);

  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleCreateTask(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    const taskData = {
      title: form.title.trim(),
      description: form.description.trim(),
      instructions: form.instructions.trim(),
      reward: Number(form.reward),
      slots: Number(form.slots),
      deadline: new Date(form.deadline).toISOString(),
    };

    if (
      !Number.isFinite(taskData.reward) ||
      taskData.reward < 1
    ) {
      setError("Enter a valid reward amount.");
      return;
    }

    if (
      !Number.isInteger(taskData.slots) ||
      taskData.slots < 1
    ) {
      setError("Enter a valid number of task slots.");
      return;
    }

    if (
      !form.deadline ||
      new Date(form.deadline) <= new Date()
    ) {
      setError("Choose a future deadline.");
      return;
    }

    setIsCreating(true);

    try {
      await createBusinessTask(taskData);

      setForm({ ...emptyForm });

      setSuccess("Your paid task has been created successfully.");

      await loadTasks();
    } catch (err) {
      setError(err.message || "Unable to create this task.");
    } finally {
      setIsCreating(false);
    }
  }

  async function handleReview(submission, status) {
    const action = status === "approved" ? "approve" : "reject";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this submission?`
    );

    if (!confirmed) return;

    let reviewNote = "";

    if (status === "rejected") {
      reviewNote =
        window.prompt("Enter a reason for rejecting this submission:") || "";

      if (reviewNote.trim().length < 5) {
        setError("Please provide a rejection reason of at least 5 characters.");
        return;
      }
    }

    setError("");
    setSuccess("");
    setReviewingId(submission.id);

    try {
      await reviewBusinessTaskSubmission(
        submission.id,
        status,
        reviewNote
      );

      setSuccess(
        status === "approved"
          ? "Submission approved. The reward has been recorded."
          : "Submission rejected."
      );

      await Promise.all([
        loadSubmissions(),
        loadTasks(),
      ]);
    } catch (err) {
      setError(err.message || "Unable to review this submission.");
    } finally {
      setReviewingId(null);
    }
  }

  const openTasks = tasks.filter(
    (task) => task.status === "open"
  ).length;

  const pendingSubmissions = submissions.filter(
    (item) => item.status === "pending"
  ).length;

  const approvedSubmissions = submissions.filter(
    (item) => item.status === "approved"
  ).length;

  return (
    <section className="business-tasks-page">

      {/* HEADER */}
      <div className="business-tasks-heading">
        <div>
          <p className="dashboard-eyebrow">
            BUSINESS WORKSPACE
          </p>

          <h2>Tasks & Jobs</h2>

          <p>
            Create paid tasks, receive submissions and reward
            individuals when their work is approved.
          </p>
        </div>

        <div className="business-tasks-heading-icon">
          <ClipboardList size={27} />
        </div>
      </div>

      {/* STATISTICS */}
      <div className="business-task-stats">

        <article>
          <div className="business-task-stat-icon">
            <ClipboardList size={20} />
          </div>

          <div>
            <span>Total tasks</span>
            <strong>
              {isLoadingTasks ? "..." : tasks.length}
            </strong>
          </div>
        </article>

        <article>
          <div className="business-task-stat-icon">
            <Clock size={20} />
          </div>

          <div>
            <span>Open tasks</span>
            <strong>
              {isLoadingTasks ? "..." : openTasks}
            </strong>
          </div>
        </article>

        <article>
          <div className="business-task-stat-icon">
            <Users size={20} />
          </div>

          <div>
            <span>Pending reviews</span>
            <strong>
              {isLoadingSubmissions ? "..." : pendingSubmissions}
            </strong>
          </div>
        </article>

        <article>
          <div className="business-task-stat-icon">
            <CheckCircle2 size={20} />
          </div>

          <div>
            <span>Approved work</span>
            <strong>
              {isLoadingSubmissions ? "..." : approvedSubmissions}
            </strong>
          </div>
        </article>

      </div>

      {/* MESSAGES */}
      {error && (
        <div className="business-task-message is-error" role="alert">
          <XCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="business-task-message is-success" role="status">
          <CheckCircle2 size={18} />
          <span>{success}</span>
        </div>
      )}

      {/* TABS */}
      <div className="business-task-tabs">
        <button
          type="button"
          className={activeTab === "tasks" ? "active" : ""}
          onClick={() => setActiveTab("tasks")}
        >
          <ClipboardList size={17} />
          My Tasks
        </button>

        <button
          type="button"
          className={activeTab === "submissions" ? "active" : ""}
          onClick={() => setActiveTab("submissions")}
        >
          <Users size={17} />
          Submissions

          {pendingSubmissions > 0 && (
            <span className="business-task-tab-count">
              {pendingSubmissions}
            </span>
          )}
        </button>
      </div>

      {/* TASKS TAB */}
      {activeTab === "tasks" && (
        <div className="business-tasks-layout">

          {/* CREATE TASK FORM */}
          <form
            className="business-task-form"
            onSubmit={handleCreateTask}
          >
            <div className="business-task-form-heading">
              <div>
                <span>NEW TASK</span>
                <h3>Create a paid task</h3>
              </div>

              <Plus size={22} />
            </div>

            <div className="business-task-field">
              <label htmlFor="task-title">
                Task title
              </label>

              <input
                id="task-title"
                name="title"
                value={form.title}
                onChange={updateField}
                placeholder="e.g. Promote our new product"
                maxLength={100}
                required
              />
            </div>

            <div className="business-task-field">
              <label htmlFor="task-description">
                Description
              </label>

              <textarea
                id="task-description"
                name="description"
                value={form.description}
                onChange={updateField}
                placeholder="Explain what the task is about..."
                rows={3}
                maxLength={2000}
                required
              />
            </div>

            <div className="business-task-field">
              <label htmlFor="task-instructions">
                Task instructions
              </label>

              <textarea
                id="task-instructions"
                name="instructions"
                value={form.instructions}
                onChange={updateField}
                placeholder="Explain exactly what participants must do and submit..."
                rows={4}
                maxLength={3000}
                required
              />
            </div>

            <div className="business-task-form-grid">

              <div className="business-task-field">
                <label htmlFor="task-reward">
                  Reward per person (₦)
                </label>

                <input
                  id="task-reward"
                  name="reward"
                  type="number"
                  min="1"
                  step="1"
                  value={form.reward}
                  onChange={updateField}
                  placeholder="e.g. 1000"
                  required
                />
              </div>

              <div className="business-task-field">
                <label htmlFor="task-slots">
                  Available slots
                </label>

                <input
                  id="task-slots"
                  name="slots"
                  type="number"
                  min="1"
                  step="1"
                  value={form.slots}
                  onChange={updateField}
                  placeholder="e.g. 20"
                  required
                />
              </div>

            </div>

            <div className="business-task-field">
              <label htmlFor="task-deadline">
                Application deadline
              </label>

              <input
                id="task-deadline"
                name="deadline"
                type="datetime-local"
                min={getDeadlineMinimum()}
                value={form.deadline}
                onChange={updateField}
                required
              />
            </div>

            <div className="business-task-reward-preview">
              <Wallet size={19} />

              <div>
                <span>Maximum potential task rewards</span>

                <strong>
                  {formatNaira(
                    Number(form.reward) * Number(form.slots)
                  )}
                </strong>

                <small>
                  Reward per person × available slots.
                  This is an estimate, not a payment.
                </small>
              </div>
            </div>

            <button
              type="submit"
              className="business-task-submit"
              disabled={isCreating}
            >
              {isCreating ? (
                <>
                  <LoaderCircle size={18} className="is-spinning" />
                  Creating task...
                </>
              ) : (
                <>
                  <Plus size={18} />
                  Create paid task
                </>
              )}
            </button>

            <p className="business-task-footnote">
              Approved submissions create records in your
              individuals' Uplinka earnings ledger. No money
              is transferred automatically.
            </p>
          </form>

          {/* TASK LIST */}
          <div className="business-task-list">

            <div className="business-task-list-heading">
              <div>
                <h3>Your tasks</h3>
                <p>
                  Tasks created in this business workspace.
                </p>
              </div>

              <span>{tasks.length}</span>
            </div>

            {isLoadingTasks ? (
              <div className="business-task-empty">
                <LoaderCircle size={25} className="is-spinning" />
                <p>Loading your tasks...</p>
              </div>
            ) : taskError ? (
              <div className="business-task-empty is-error">
                <XCircle size={25} />
                <p>{taskError}</p>

                <button type="button" onClick={loadTasks}>
                  Try again
                </button>
              </div>
            ) : tasks.length === 0 ? (
              <div className="business-task-empty">
                <ClipboardList size={30} />
                <h4>No tasks created yet</h4>
                <p>
                  Create your first paid task using the form.
                  It will appear here.
                </p>
              </div>
            ) : (
              <div className="business-task-list-items">
                {tasks.map((task) => (
                  <article
                    className="business-task-card"
                    key={task.id}
                  >
                    <div className="business-task-card-top">
                      <span
                        className={`business-task-status status-${task.status}`}
                      >
                        {task.status}
                      </span>

                      <span className="business-task-reward">
                        {formatNaira(task.reward)}
                      </span>
                    </div>

                    <h4>{task.title}</h4>

                    <p>{task.description}</p>

                    <div className="business-task-card-meta">
                      <span>
                        <Users size={15} />
                        {task.slots} slots
                      </span>

                      <span>
                        <CalendarDays size={15} />
                        Due {formatDate(task.deadline)}
                      </span>
                    </div>

                    <div className="business-task-card-instructions">
                      <strong>Instructions</strong>
                      <p>{task.instructions}</p>
                    </div>
                  </article>
                ))}
              </div>
            )}

          </div>
        </div>
      )}

      {/* SUBMISSIONS TAB */}
      {activeTab === "submissions" && (
        <div className="business-task-submissions">

          <div className="business-task-list-heading">
            <div>
              <h3>Task submissions</h3>
              <p>
                Review work submitted by individuals.
              </p>
            </div>

            <span>{submissions.length}</span>
          </div>

          {isLoadingSubmissions ? (
            <div className="business-task-empty">
              <LoaderCircle size={25} className="is-spinning" />
              <p>Loading submissions...</p>
            </div>
          ) : submissionError ? (
            <div className="business-task-empty is-error">
              <XCircle size={25} />
              <p>{submissionError}</p>

              <button type="button" onClick={loadSubmissions}>
                Try again
              </button>
            </div>
          ) : submissions.length === 0 ? (
            <div className="business-task-empty">
              <Users size={30} />
              <h4>No submissions yet</h4>
              <p>
                When individuals submit work for your tasks,
                their submissions will appear here.
              </p>
            </div>
          ) : (
            <div className="business-task-submission-list">

              {submissions.map((submission) => (
                <article
                  className="business-task-submission"
                  key={submission.id}
                >
                  <div className="business-task-submission-top">
                    <div>
                      <h4>{submission.taskTitle}</h4>

                      <p>
                        Submitted by{" "}
                        <strong>
                          {submission.applicantName || "Individual"}
                        </strong>
                      </p>
                    </div>

                    <span
                      className={`business-task-status status-${submission.status}`}
                    >
                      {submission.status}
                    </span>
                  </div>

                  <div className="business-task-submission-reward">
                    <Wallet size={16} />
                    {formatNaira(submission.reward)}
                  </div>

                  {submission.message && (
                    <div className="business-task-submission-message">
                      <FileText size={17} />
                      <p>{submission.message}</p>
                    </div>
                  )}

                  {submission.evidenceUrl && (
                    <a
                      href={submission.evidenceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="business-task-evidence"
                    >
                      View submitted evidence
                      <ExternalLink size={15} />
                    </a>
                  )}

                  {submission.reviewNote && (
                    <div className="business-task-review-note">
                      <strong>Review note</strong>
                      <p>{submission.reviewNote}</p>
                    </div>
                  )}

                  <div className="business-task-submission-footer">
                    <span>
                      Submitted {formatDate(submission.createdAt)}
                    </span>

                    {submission.status === "pending" && (
                      <div className="business-task-review-actions">
                        <button
                          type="button"
                          className="is-reject"
                          disabled={reviewingId === submission.id}
                          onClick={() =>
                            handleReview(submission, "rejected")
                          }
                        >
                          <XCircle size={16} />
                          Reject
                        </button>

                        <button
                          type="button"
                          className="is-approve"
                          disabled={reviewingId === submission.id}
                          onClick={() =>
                            handleReview(submission, "approved")
                          }
                        >
                          {reviewingId === submission.id ? (
                            <LoaderCircle size={16} className="is-spinning" />
                          ) : (
                            <CheckCircle2 size={16} />
                          )}

                          Approve
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ))}

            </div>
          )}
        </div>
      )}

    </section>
  );
}

export default BusinessTasksPage;

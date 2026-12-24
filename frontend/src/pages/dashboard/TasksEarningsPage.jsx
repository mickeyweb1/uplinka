import { useCallback, useEffect, useRef, useState } from "react";

import {
  ClipboardList,
  Wallet,
  Clock,
  CheckCircle2,
  XCircle,
  CalendarDays,
  Building2,
  ArrowRight,
  ExternalLink,
  RefreshCw,
  LoaderCircle,
  FileText,
  Search,
  X,
} from "lucide-react";

import {
  getAvailableTasks,
  submitTask,
  getMyTaskSubmissions,
  getMyEarnings,
} from "../../data/tasks.js";

import "../../styles/individual-tasks.css";

const emptySubmission = {
  message: "",
  evidenceUrl: "",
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

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getStatusLabel(status) {
  switch (status) {
    case "approved":
      return "Approved";

    case "rejected":
      return "Rejected";

    case "pending":
      return "Under review";

    case "confirmed":
      return "Confirmed";

    default:
      return status || "Unknown";
  }
}

function IndividualTasksEarningsPage() {
  const [activeTab, setActiveTab] = useState("available");

  const [tasks, setTasks] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [taskSearch, setTaskSearch] = useState("");
  const [debouncedTaskSearch, setDebouncedTaskSearch] = useState("");

  const [earnings, setEarnings] = useState([]);
  const [earningsSummary, setEarningsSummary] = useState({
    total: 0,
    pending: 0,
    confirmed: 0,
  });

  const [isLoadingTasks, setIsLoadingTasks] = useState(true);
  const [isLoadingSubmissions, setIsLoadingSubmissions] = useState(true);
  const [isLoadingEarnings, setIsLoadingEarnings] = useState(true);

  const [taskError, setTaskError] = useState("");
  const [submissionError, setSubmissionError] = useState("");
  const [earningsError, setEarningsError] = useState("");

  const [selectedTask, setSelectedTask] = useState(null);
  const [submissionForm, setSubmissionForm] = useState({
    ...emptySubmission,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const taskRequestRef = useRef(null);
  const taskRequestSequenceRef = useRef(0);
  const isMountedRef = useRef(true);

  // LOAD AVAILABLE TASKS
  const loadTasks = useCallback(async (searchTerm = "") => {
    const requestSequence = ++taskRequestSequenceRef.current;

    taskRequestRef.current?.abort();

    const controller = new AbortController();
    taskRequestRef.current = controller;

    setIsLoadingTasks(true);
    setTaskError("");

    try {
      const result = await getAvailableTasks(searchTerm, {
        signal: controller.signal,
      });

      if (
        !isMountedRef.current ||
        requestSequence !== taskRequestSequenceRef.current
      ) {
        return;
      }

      setTasks(Array.isArray(result) ? result : []);
    } catch (err) {
      if (
        err.name === "AbortError" ||
        !isMountedRef.current ||
        requestSequence !== taskRequestSequenceRef.current
      ) {
        return;
      }

      setTaskError(
        err.message || "Unable to load available tasks."
      );
    } finally {
      if (
        isMountedRef.current &&
        requestSequence === taskRequestSequenceRef.current
      ) {
        setIsLoadingTasks(false);
      }
    }
  }, []);

  // LOAD MY SUBMISSIONS
  const loadSubmissions = useCallback(async () => {
    setIsLoadingSubmissions(true);
    setSubmissionError("");

    try {
      const result = await getMyTaskSubmissions();

      setSubmissions(
        Array.isArray(result) ? result : []
      );
    } catch (err) {
      setSubmissionError(
        err.message || "Unable to load your submissions."
      );
    } finally {
      setIsLoadingSubmissions(false);
    }
  }, []);

  // LOAD EARNINGS
  const loadEarnings = useCallback(async () => {
    setIsLoadingEarnings(true);
    setEarningsError("");

    try {
      const result = await getMyEarnings();

      setEarnings(result.earnings || []);

      setEarningsSummary(
        result.summary || {
          total: 0,
          pending: 0,
          confirmed: 0,
        }
      );
    } catch (err) {
      setEarningsError(
        err.message || "Unable to load your earnings."
      );
    } finally {
      setIsLoadingEarnings(false);
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
      taskRequestRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedTaskSearch(taskSearch.trim());
    }, 300);

    return () => {
      window.clearTimeout(timer);
    };
  }, [taskSearch]);

  useEffect(() => {
    loadTasks(debouncedTaskSearch);
  }, [debouncedTaskSearch, loadTasks]);

  useEffect(() => {
    loadSubmissions();
    loadEarnings();
  }, [loadSubmissions, loadEarnings]);

  // REFRESH ALL DATA
  async function refreshAll() {
    setSuccess("");
    setError("");

    await Promise.all([
      loadTasks(debouncedTaskSearch),
      loadSubmissions(),
      loadEarnings(),
    ]);
  }

  // OPEN TASK DETAILS
  function openTask(task) {
    setSelectedTask(task);
    setSubmissionForm({ ...emptySubmission });
    setError("");
    setSuccess("");
  }

  function closeTask() {
    if (isSubmitting) return;

    setSelectedTask(null);
    setSubmissionForm({ ...emptySubmission });
  }

  // UPDATE FORM
  function updateSubmissionField(event) {
    const { name, value } = event.target;

    setSubmissionForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  // SUBMIT COMPLETED WORK
  async function handleSubmitWork(event) {
    event.preventDefault();

    if (!selectedTask) return;

    setError("");
    setSuccess("");

    const message = submissionForm.message.trim();
    const evidenceUrl = submissionForm.evidenceUrl.trim();

    if (!message && !evidenceUrl) {
      setError(
        "Describe your completed work or provide an evidence link."
      );
      return;
    }

    setIsSubmitting(true);

    try {
      await submitTask(selectedTask.id, {
        message,
        evidenceUrl,
      });

      setSelectedTask(null);
      setSubmissionForm({ ...emptySubmission });

      setSuccess(
        "Your work has been submitted successfully. The business will review it."
      );

      await Promise.all([
        loadTasks(debouncedTaskSearch),
        loadSubmissions(),
      ]);

      setActiveTab("submissions");
    } catch (err) {
      setError(
        err.message || "Unable to submit your work."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  // TASKS ALREADY SUBMITTED BY THIS INDIVIDUAL
  const submittedTaskIds = new Set(
    submissions.map((item) => item.taskId).filter(Boolean)
  );

  const availableTasks = tasks.filter(
    (task) => !submittedTaskIds.has(task.id)
  );

  const pendingSubmissions = submissions.filter(
    (item) => item.status === "pending"
  ).length;

  const approvedSubmissions = submissions.filter(
    (item) => item.status === "approved"
  ).length;

  function clearTaskSearch() {
    setTaskSearch("");
    setDebouncedTaskSearch("");
  }

  return (
    <section className="individual-tasks-page">

      {/* HEADER */}
      <div className="individual-tasks-heading">
        <div>
          <p className="dashboard-eyebrow">
            INDIVIDUAL WORKSPACE
          </p>

          <h2>Tasks & Earnings</h2>

          <p>
            Discover paid tasks, complete them and earn rewards
            when businesses approve your work.
          </p>
        </div>

        <button
          type="button"
          className="individual-task-refresh"
          onClick={refreshAll}
          title="Refresh your task information"
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {/* SUMMARY */}
      <div className="individual-task-stats">

        <article>
          <div className="individual-task-stat-icon">
            <ClipboardList size={20} />
          </div>

          <div>
            <span>Available tasks</span>
            <strong>
              {isLoadingTasks ? "..." : availableTasks.length}
            </strong>
          </div>
        </article>

        <article>
          <div className="individual-task-stat-icon">
            <Clock size={20} />
          </div>

          <div>
            <span>Pending reviews</span>
            <strong>
              {isLoadingSubmissions ? "..." : pendingSubmissions}
            </strong>
          </div>
        </article>

        <article>
          <div className="individual-task-stat-icon">
            <CheckCircle2 size={20} />
          </div>

          <div>
            <span>Approved tasks</span>
            <strong>
              {isLoadingSubmissions ? "..." : approvedSubmissions}
            </strong>
          </div>
        </article>

        <article>
          <div className="individual-task-stat-icon">
            <Wallet size={20} />
          </div>

          <div>
            <span>Confirmed rewards</span>
            <strong>
              {isLoadingEarnings
                ? "..."
                : formatNaira(earningsSummary.confirmed)}
            </strong>
          </div>
        </article>

      </div>

      {/* MESSAGES */}
      {error && (
        <div className="individual-task-message is-error" role="alert">
          <XCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="individual-task-message is-success" role="status">
          <CheckCircle2 size={18} />
          <span>{success}</span>
        </div>
      )}

      {/* TABS */}
      <div className="individual-task-tabs" role="tablist">

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "available"}
          className={activeTab === "available" ? "active" : ""}
          onClick={() => {
            setActiveTab("available");
            setError("");
            setSuccess("");
          }}
        >
          <ClipboardList size={17} />
          Available Tasks
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "submissions"}
          className={activeTab === "submissions" ? "active" : ""}
          onClick={() => {
            setActiveTab("submissions");
            setError("");
            setSuccess("");
          }}
        >
          <Clock size={17} />
          My Submissions

          {pendingSubmissions > 0 && (
            <span className="individual-task-tab-count">
              {pendingSubmissions}
            </span>
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "earnings"}
          className={activeTab === "earnings" ? "active" : ""}
          onClick={() => {
            setActiveTab("earnings");
            setError("");
            setSuccess("");
          }}
        >
          <Wallet size={17} />
          Earnings
        </button>

      </div>

      {/* AVAILABLE TASKS */}
      {activeTab === "available" && (
        <section className="individual-task-panel">

          <div className="individual-task-panel-heading">
            <div>
              <h3>Available paid tasks</h3>
              <p>
                Select a task, read its instructions and submit your work.
              </p>
            </div>

            <ClipboardList size={24} />
          </div>

          <form
            className={`individual-task-search ${
              taskSearch.trim() ? "is-active" : ""
            }`}
            role="search"
            aria-label="Search available tasks"
            onSubmit={(event) => event.preventDefault()}
          >
            <Search size={18} aria-hidden="true" />

            <input
              id="available-task-search"
              type="search"
              value={taskSearch}
              maxLength={100}
              onChange={(event) => setTaskSearch(event.target.value)}
              placeholder="Search tasks by title or description..."
              aria-label="Search available tasks by title or description"
              aria-controls="available-task-results"
              aria-busy={isLoadingTasks}
            />

            {taskSearch && (
              <button
                type="button"
                onClick={clearTaskSearch}
                aria-label="Clear task search"
                title="Clear search"
              >
                <X size={17} aria-hidden="true" />
              </button>
            )}
          </form>

          {isLoadingTasks ? (
            <div className="individual-task-empty">
              <LoaderCircle className="is-spinning" size={27} />
              <p>Loading available tasks...</p>
            </div>
          ) : taskError ? (
            <div className="individual-task-empty is-error">
              <XCircle size={27} />
              <h4>Unable to load tasks</h4>
              <p>{taskError}</p>

              <button
                type="button"
                onClick={() => loadTasks(debouncedTaskSearch)}
              >
                Try again
              </button>
            </div>
          ) : availableTasks.length === 0 ? (
            <div className="individual-task-empty">
              <ClipboardList size={30} />

              <h4>
                {debouncedTaskSearch
                  ? "No tasks match your search"
                  : "No available tasks right now"}
              </h4>

              <p>
                {debouncedTaskSearch
                  ? `No task titles or descriptions match "${debouncedTaskSearch}". Try another search or clear it.`
                  : "New paid tasks from Uplinka businesses will appear here. Check again later."}
              </p>

              <button
                type="button"
                onClick={
                  debouncedTaskSearch
                    ? clearTaskSearch
                    : () => loadTasks("")
                }
              >
                {debouncedTaskSearch ? "Clear search" : "Refresh tasks"}
              </button>
            </div>
          ) : (
            <div
              id="available-task-results"
              className="individual-task-grid"
            >

              {availableTasks.map((task) => (
                <article
                  className="individual-task-card"
                  key={task.id}
                >
                  <div className="individual-task-card-top">
                    <span className="individual-task-open">
                      Open task
                    </span>

                    <span className="individual-task-reward">
                      {formatNaira(task.reward)}
                    </span>
                  </div>

                  <h4>{task.title}</h4>

                  <p className="individual-task-description">
                    {task.description}
                  </p>

                  <div className="individual-task-business">
                    <Building2 size={15} />
                    <span>
                      {task.businessName || "Uplinka business"}
                    </span>
                  </div>

                  <div className="individual-task-meta">
                    <span>
                      <ClipboardList size={15} />
                      {task.slots} available slots
                    </span>

                    <span>
                      <CalendarDays size={15} />
                      Due {formatDate(task.deadline)}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="individual-task-open-button"
                    onClick={() => openTask(task)}
                  >
                    View task and submit
                    <ArrowRight size={16} />
                  </button>
                </article>
              ))}

            </div>
          )}

        </section>
      )}

      {/* MY SUBMISSIONS */}
      {activeTab === "submissions" && (
        <section className="individual-task-panel">

          <div className="individual-task-panel-heading">
            <div>
              <h3>My submissions</h3>
              <p>
                Follow the review status of work you have submitted.
              </p>
            </div>

            <Clock size={24} />
          </div>

          {isLoadingSubmissions ? (
            <div className="individual-task-empty">
              <LoaderCircle size={27} className="is-spinning" />
              <p>Loading your submissions...</p>
            </div>
          ) : submissionError ? (
            <div className="individual-task-empty is-error">
              <XCircle size={27} />
              <h4>Unable to load submissions</h4>
              <p>{submissionError}</p>

              <button type="button" onClick={loadSubmissions}>
                Try again
              </button>
            </div>
          ) : submissions.length === 0 ? (
            <div className="individual-task-empty">
              <FileText size={30} />

              <h4>You haven't submitted any tasks</h4>

              <p>
                When you complete a paid task and submit your work,
                its review status will appear here.
              </p>

              <button
                type="button"
                onClick={() => setActiveTab("available")}
              >
                Explore available tasks
              </button>
            </div>
          ) : (
            <div className="individual-submission-list">

              {submissions.map((submission) => (
                <article
                  className="individual-submission-card"
                  key={submission.id}
                >
                  <div className="individual-submission-top">
                    <div>
                      <h4>{submission.taskTitle || "Paid task"}</h4>

                      <p>
                        {submission.businessName || "Uplinka business"}
                      </p>
                    </div>

                    <span
                      className={`individual-task-status status-${submission.status}`}
                    >
                      {getStatusLabel(submission.status)}
                    </span>
                  </div>

                  <div className="individual-submission-reward">
                    <Wallet size={16} />
                    <strong>{formatNaira(submission.reward)}</strong>
                  </div>

                  {submission.message && (
                    <div className="individual-submission-detail">
                      <strong>Your submission</strong>
                      <p>{submission.message}</p>
                    </div>
                  )}

                  {submission.evidenceUrl && (
                    <a
                      href={submission.evidenceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="individual-submission-evidence"
                    >
                      View submitted evidence
                      <ExternalLink size={14} />
                    </a>
                  )}

                  {submission.reviewNote && (
                    <div className="individual-submission-review">
                      <strong>Business review</strong>
                      <p>{submission.reviewNote}</p>
                    </div>
                  )}

                  <div className="individual-submission-footer">
                    <span>
                      Submitted {formatDate(submission.createdAt)}
                    </span>

                    {submission.reviewedAt && (
                      <span>
                        Reviewed {formatDate(submission.reviewedAt)}
                      </span>
                    )}
                  </div>
                </article>
              ))}

            </div>
          )}

        </section>
      )}

      {/* EARNINGS */}
      {activeTab === "earnings" && (
        <section className="individual-task-panel">

          <div className="individual-task-panel-heading">
            <div>
              <h3>Your earnings</h3>
              <p>
                Rewards recorded after businesses approve your work.
              </p>
            </div>

            <Wallet size={24} />
          </div>

          {earningsError && (
            <div className="individual-task-message is-error">
              <XCircle size={18} />
              <span>{earningsError}</span>
            </div>
          )}

          <div className="individual-earnings-summary">

            <article>
              <span>Total recorded</span>

              <strong>
                {isLoadingEarnings
                  ? "..."
                  : formatNaira(earningsSummary.total)}
              </strong>
            </article>

            <article>
              <span>Confirmed rewards</span>

              <strong>
                {isLoadingEarnings
                  ? "..."
                  : formatNaira(earningsSummary.confirmed)}
              </strong>
            </article>

            <article>
              <span>Pending rewards</span>

              <strong>
                {isLoadingEarnings
                  ? "..."
                  : formatNaira(earningsSummary.pending)}
              </strong>
            </article>

          </div>

          <div className="individual-earnings-note">
            <Wallet size={18} />

            <p>
              These are records of your task rewards.
              Automatic withdrawals and bank payments are not
              available yet.
            </p>
          </div>

          <div className="individual-earnings-history-heading">
            <h4>Reward history</h4>
            <span>{earnings.length} records</span>
          </div>

          {isLoadingEarnings ? (
            <div className="individual-task-empty">
              <LoaderCircle size={25} className="is-spinning" />
              <p>Loading earnings...</p>
            </div>
          ) : earnings.length === 0 ? (
            <div className="individual-task-empty">
              <Wallet size={30} />

              <h4>No earnings records yet</h4>

              <p>
                Your approved task rewards will appear here.
              </p>

              <button
                type="button"
                onClick={() => setActiveTab("available")}
              >
                Find paid tasks
              </button>
            </div>
          ) : (
            <div className="individual-earnings-list">

              {earnings.map((earning) => (
                <article
                  className="individual-earning-row"
                  key={earning.id}
                >
                  <div className="individual-earning-icon">
                    <Wallet size={19} />
                  </div>

                  <div className="individual-earning-details">
                    <strong>{earning.taskTitle}</strong>

                    <span>
                      {earning.businessName || "Uplinka business"}
                      {" · "}
                      {formatDate(earning.createdAt)}
                    </span>
                  </div>

                  <div className="individual-earning-amount">
                    <strong>{formatNaira(earning.amount)}</strong>

                    <span
                      className={`individual-task-status status-${earning.status}`}
                    >
                      {getStatusLabel(earning.status)}
                    </span>
                  </div>
                </article>
              ))}

            </div>
          )}

        </section>
      )}

      {/* TASK DETAILS AND SUBMISSION MODAL */}
      {selectedTask && (
        <div className="individual-task-modal-layer">

          <button
            type="button"
            className="individual-task-modal-backdrop"
            onClick={closeTask}
            aria-label="Close task details"
          />

          <section
            className="individual-task-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="individual-task-modal-title"
          >
            <div className="individual-task-modal-heading">
              <div>
                <p className="dashboard-eyebrow">
                  PAID TASK DETAILS
                </p>

                <h3 id="individual-task-modal-title">
                  {selectedTask.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={closeTask}
                disabled={isSubmitting}
                aria-label="Close"
              >
                <XCircle size={21} />
              </button>
            </div>

            <div className="individual-task-modal-reward">
              <span>Reward for approved work</span>
              <strong>{formatNaira(selectedTask.reward)}</strong>
            </div>

            <div className="individual-task-modal-section">
              <h4>Description</h4>
              <p>{selectedTask.description}</p>
            </div>

            <div className="individual-task-modal-section">
              <h4>What you need to do</h4>
              <p>{selectedTask.instructions}</p>
            </div>

            <div className="individual-task-modal-meta">
              <span>
                <Building2 size={15} />
                {selectedTask.businessName || "Uplinka business"}
              </span>

              <span>
                <CalendarDays size={15} />
                Due {formatDate(selectedTask.deadline)}
              </span>
            </div>

            <form
              className="individual-task-submit-form"
              onSubmit={handleSubmitWork}
            >
              <div>
                <h4>Submit your completed work</h4>

                <p>
                  Explain what you completed. You can also attach
                  a link to your evidence.
                </p>
              </div>

              <label htmlFor="task-submission-message">
                Work description
              </label>

              <textarea
                id="task-submission-message"
                name="message"
                rows={4}
                maxLength={2000}
                value={submissionForm.message}
                onChange={updateSubmissionField}
                placeholder="Describe the work you completed..."
              />

              <label htmlFor="task-submission-evidence">
                Evidence link (optional)
              </label>

              <input
                id="task-submission-evidence"
                name="evidenceUrl"
                type="url"
                maxLength={1000}
                value={submissionForm.evidenceUrl}
                onChange={updateSubmissionField}
                placeholder="https://..."
              />

              <button
                type="submit"
                className="individual-task-submit-button"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <LoaderCircle size={17} className="is-spinning" />
                    Submitting...
                  </>
                ) : (
                  <>
                    Submit work
                    <ArrowRight size={17} />
                  </>
                )}
              </button>
            </form>

          </section>
        </div>
      )}

    </section>
  );
}

export default IndividualTasksEarningsPage;

import { useCallback, useEffect, useState } from "react";
import {
  BriefcaseBusiness,
  Plus,
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  MapPin,
  CalendarDays,
  ExternalLink,
  RefreshCw,
  LoaderCircle,
  UserRound,
  Trash2
} from "lucide-react";

import {
  getBusinessJobs,
  createBusinessJob,
  updateBusinessJobStatus,
  getBusinessJobApplications,
  reviewBusinessJobApplication,
} from "../../data/jobs.js";

import "../../styles/jobs.css";

const emptyForm = {
  title: "",
  category: "",
  employmentType: "full_time",
  workplaceType: "onsite",
  location: "",
  salary: "",
  description: "",
  responsibilities: "",
  requirements: "",
  applicationDeadline: "",
  applicationQuestions: []
};

const employmentLabels = {
  full_time: "Full-time",
  part_time: "Part-time",
  contract: "Contract",
  internship: "Internship",
  temporary: "Temporary",
};

const workplaceLabels = {
  onsite: "On-site",
  hybrid: "Hybrid",
  remote: "Remote",
};

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function BusinessJobsPage() {
  const [activeTab, setActiveTab] = useState("jobs");

  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);

  const [form, setForm] = useState({ ...emptyForm });

  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [reviewingId, setReviewingId] = useState(null);
  const [updatingJobId, setUpdatingJobId] = useState(null);

  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [jobFilter, setJobFilter] = useState("all");
  const [applicationFilter, setApplicationFilter] = useState("pending");

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");

    try {
      const [jobResults, applicationResults] = await Promise.all([
        getBusinessJobs(),
        getBusinessJobApplications(),
      ]);

      setJobs(Array.isArray(jobResults) ? jobResults : []);
      setApplications(
        Array.isArray(applicationResults) ? applicationResults : []
      );
    } catch (err) {
      setLoadError(
        err.message || "Unable to load your jobs and applications."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function addApplicationQuestion() {
  if (form.applicationQuestions.length >= 15) {
    setError("You can add a maximum of 15 questions.");
    return;
  }

  setError("");

  setForm((current) => ({
    ...current,
    applicationQuestions: [
      ...current.applicationQuestions,
      {
        localId: `question-${Date.now()}-${Math.random()}`,
        question: "",
        type: "theory",
        options: [],
        required: false,
      },
    ],
  }));
}

function updateApplicationQuestion(localId, updates) {
  setForm((current) => ({
    ...current,
    applicationQuestions: current.applicationQuestions.map((question) =>
      question.localId === localId
        ? { ...question, ...updates }
        : question
    ),
  }));
}

function removeApplicationQuestion(localId) {
  setForm((current) => ({
    ...current,
    applicationQuestions: current.applicationQuestions.filter(
      (question) => question.localId !== localId
    ),
  }));
}

function changeApplicationQuestionType(localId, type) {
  updateApplicationQuestion(localId, {
    type,
    options: type === "objective" ? ["", ""] : [],
  });
}

function updateQuestionOption(localId, optionIndex, value) {
  setForm((current) => ({
    ...current,
    applicationQuestions: current.applicationQuestions.map((question) => {
      if (question.localId !== localId) return question;

      return {
        ...question,
        options: question.options.map((option, index) =>
          index === optionIndex ? value : option
        ),
      };
    }),
  }));
}

function addQuestionOption(localId) {
  setForm((current) => ({
    ...current,
    applicationQuestions: current.applicationQuestions.map((question) => {
      if (question.localId !== localId) return question;

      if (question.options.length >= 8) return question;

      return {
        ...question,
        options: [...question.options, ""],
      };
    }),
  }));
}

function removeQuestionOption(localId, optionIndex) {
  setForm((current) => ({
    ...current,
    applicationQuestions: current.applicationQuestions.map((question) => {
      if (question.localId !== localId) return question;

      if (question.options.length <= 2) return question;

      return {
        ...question,
        options: question.options.filter(
          (_, index) => index !== optionIndex
        ),
      };
    }),
  }));
}

  async function handleCreateJob(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (
      !form.applicationDeadline ||
      new Date(form.applicationDeadline) <= new Date()
    ) {
      setError("Choose a future application deadline.");
      return;
    }

    for (const question of form.applicationQuestions) {
  if (!question.question.trim()) {
    setError("Please write the text for every application question.");
    return;
  }

  if (question.type === "objective") {
    const options = question.options
      .map((option) => option.trim())
      .filter(Boolean);

    if (options.length < 2 || options.length > 8) {
      setError(
        "Every objective question must have between 2 and 8 options."
      );
      return;
    }
  }
}

    const jobData = {
      ...form,
      title: form.title.trim(),
      category: form.category.trim(),
      location: form.location.trim(),
      salary: form.salary.trim() || "Negotiable",
      description: form.description.trim(),
      responsibilities: form.responsibilities.trim(),
      requirements: form.requirements.trim(),
      applicationQuestions: form.applicationQuestions.map(
  ({ question, type, options, required }) => ({
    question: question.trim(),
    type,
    options: type === "objective"
      ? options.map((option) => option.trim()).filter(Boolean)
      : [],
    required,
  })
),
      applicationDeadline: new Date(
        form.applicationDeadline
      ).toISOString(),
    };

    setIsCreating(true);

    try {
      const created = await createBusinessJob(jobData);

      setJobs((current) => [created, ...current]);
      setForm({ ...emptyForm });

      setSuccess("Your job has been published successfully.");
    } catch (err) {
      setError(err.message || "Unable to publish this job.");
    } finally {
      setIsCreating(false);
    }
  }

  async function handleJobStatus(job, status) {
    const action = status === "closed" ? "close" : "reopen";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} "${job.title}"?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setUpdatingJobId(job.id);

    try {
      const updated = await updateBusinessJobStatus(job.id, status);

      setJobs((current) =>
        current.map((item) =>
          item.id === updated.id ? updated : item
        )
      );

      setSuccess(
        status === "closed"
          ? "Job closed. Individuals can no longer apply."
          : "Job reopened."
      );
    } catch (err) {
      setError(err.message || "Unable to update this job.");
    } finally {
      setUpdatingJobId(null);
    }
  }

  async function handleReview(application, status) {
    const labels = {
      reviewing: "mark as reviewing",
      shortlisted: "shortlist",
      accepted: "accept",
      rejected: "reject",
    };

    const action = labels[status];

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${application.applicantName}'s application for "${application.jobTitle}"?`
    );

    if (!confirmed) return;

    let reviewNote = "";

    if (status === "rejected" || status === "accepted") {
      reviewNote =
        window.prompt("Add an optional note for the applicant:") || "";
    }

    setError("");
    setSuccess("");
    setReviewingId(application.id);

    try {
      await reviewBusinessJobApplication(
        application.id,
        status,
        reviewNote
      );

      setApplications((current) =>
        current.map((item) =>
          item.id === application.id
            ? {
                ...item,
                status,
                reviewNote,
                reviewedAt: new Date().toISOString(),
              }
            : item
        )
      );

      setSuccess(`Application marked as ${status}.`);
    } catch (err) {
      setError(err.message || "Unable to update this application.");
    } finally {
      setReviewingId(null);
    }
  }

  const openJobs = jobs.filter((job) => job.status === "open").length;

  const pendingApplications = applications.filter(
    (item) => item.status === "pending"
  ).length;

  const shortlistedApplications = applications.filter(
    (item) => item.status === "shortlisted"
  ).length;

  const filteredJobs = jobs.filter((job) => {
    return jobFilter === "all" || job.status === jobFilter;
  });

  const filteredApplications = applications.filter((application) => {
    return (
      applicationFilter === "all" ||
      application.status === applicationFilter
    );
  });

  return (
    <section className="jobs-page">

      {/* HEADER */}
      <div className="jobs-page-heading">
        <div>
          <p className="dashboard-eyebrow">
            BUSINESS WORKSPACE
          </p>

          <h2>Jobs</h2>

          <p>
            Publish job openings, receive applications and manage
            your recruitment process.
          </p>
        </div>

        <button
          type="button"
          className="jobs-refresh-button"
          onClick={loadData}
          disabled={isLoading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* STATS */}
      <div className="jobs-stats-grid">
        <article>
          <BriefcaseBusiness size={20} />
          <span>Total jobs</span>
          <strong>{isLoading ? "..." : jobs.length}</strong>
        </article>

        <article>
          <CheckCircle2 size={20} />
          <span>Open jobs</span>
          <strong>{isLoading ? "..." : openJobs}</strong>
        </article>

        <article>
          <Clock size={20} />
          <span>Pending applications</span>
          <strong>{isLoading ? "..." : pendingApplications}</strong>
        </article>

        <article>
          <Users size={20} />
          <span>Shortlisted</span>
          <strong>{isLoading ? "..." : shortlistedApplications}</strong>
        </article>
      </div>

      {error && (
        <div className="jobs-message is-error" role="alert">
          <XCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="jobs-message is-success" role="status">
          <CheckCircle2 size={18} />
          <span>{success}</span>
        </div>
      )}

      {loadError && (
        <div className="jobs-message is-error" role="alert">
          <XCircle size={18} />
          <span>{loadError}</span>
        </div>
      )}

      {/* TABS */}
      <div className="jobs-tabs">
        <button
          type="button"
          className={activeTab === "jobs" ? "active" : ""}
          onClick={() => setActiveTab("jobs")}
        >
          <BriefcaseBusiness size={17} />
          My Jobs
        </button>

        <button
          type="button"
          className={activeTab === "applications" ? "active" : ""}
          onClick={() => setActiveTab("applications")}
        >
          <Users size={17} />
          Applications

          {pendingApplications > 0 && (
            <span className="jobs-tab-count">
              {pendingApplications}
            </span>
          )}
        </button>
      </div>

      {/* JOBS */}
      {activeTab === "jobs" && (
        <div className="business-jobs-layout">

          <form
            className="job-create-form"
            onSubmit={handleCreateJob}
          >
            <div className="job-form-heading">
              <div>
                <span>NEW OPPORTUNITY</span>
                <h3>Publish a job</h3>
              </div>

              <Plus size={23} />
            </div>

            <div className="job-form-field">
              <label htmlFor="job-title">Job title *</label>
              <input
                id="job-title"
                name="title"
                value={form.title}
                onChange={updateField}
                placeholder="e.g. Frontend Developer"
                maxLength={120}
                required
              />
            </div>

            <div className="job-form-field">
              <label htmlFor="job-category">Category *</label>
              <input
                id="job-category"
                name="category"
                value={form.category}
                onChange={updateField}
                placeholder="e.g. Technology, Sales, Design"
                maxLength={80}
                required
              />
            </div>

            <div className="job-form-grid">
              <div className="job-form-field">
                <label htmlFor="job-employment-type">
                  Employment type *
                </label>

                <select
                  id="job-employment-type"
                  name="employmentType"
                  value={form.employmentType}
                  onChange={updateField}
                  required
                >
                  <option value="full_time">Full-time</option>
                  <option value="part_time">Part-time</option>
                  <option value="contract">Contract</option>
                  <option value="internship">Internship</option>
                  <option value="temporary">Temporary</option>
                </select>
              </div>

              <div className="job-form-field">
                <label htmlFor="job-workplace-type">
                  Workplace *
                </label>

                <select
                  id="job-workplace-type"
                  name="workplaceType"
                  value={form.workplaceType}
                  onChange={updateField}
                  required
                >
                  <option value="onsite">On-site</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="remote">Remote</option>
                </select>
              </div>
            </div>

            <div className="job-form-grid">
              <div className="job-form-field">
                <label htmlFor="job-location">Location *</label>
                <input
                  id="job-location"
                  name="location"
                  value={form.location}
                  onChange={updateField}
                  placeholder="e.g. Ikeja, Lagos"
                  maxLength={150}
                  required
                />
              </div>

              <div className="job-form-field">
                <label htmlFor="job-salary">
                  Salary / compensation
                </label>
                <input
                  id="job-salary"
                  name="salary"
                  value={form.salary}
                  onChange={updateField}
                  placeholder="e.g. ₦150,000/month"
                  maxLength={100}
                />
              </div>
            </div>

            <div className="job-form-field">
              <label htmlFor="job-description">
                Job description *
              </label>

              <textarea
                id="job-description"
                name="description"
                rows={4}
                maxLength={5000}
                value={form.description}
                onChange={updateField}
                placeholder="Describe the role and what the person will do..."
                required
              />
            </div>

            <div className="job-form-field">
              <label htmlFor="job-responsibilities">
                Responsibilities
              </label>

              <textarea
                id="job-responsibilities"
                name="responsibilities"
                rows={4}
                maxLength={4000}
                value={form.responsibilities}
                onChange={updateField}
                placeholder="List the main responsibilities..."
              />
            </div>

            <div className="job-form-field">
              <label htmlFor="job-requirements">
                Requirements *
              </label>

              <textarea
                id="job-requirements"
                name="requirements"
                rows={4}
                maxLength={4000}
                value={form.requirements}
                onChange={updateField}
                placeholder="Skills, experience, education or qualifications required..."
                required
              />
            </div>

            {/* OPTIONAL APPLICATION QUESTION BUILDER */}
<div className="job-question-builder">

  <div className="job-question-builder-heading">
    <div>
      <span>OPTIONAL</span>
      <h3>Application questions</h3>

      <p>
        Add extra questions applicants should answer
        when applying for this job.
      </p>
    </div>
  </div>

  {form.applicationQuestions.map((question, index) => (
    <div
      className="job-question-card"
      key={question.localId}
    >
      <div className="job-question-card-top">
        <strong>Question {index + 1}</strong>

        <button
          type="button"
          onClick={() =>
            removeApplicationQuestion(question.localId)
          }
          aria-label={`Remove question ${index + 1}`}
          title="Remove question"
        >
          <Trash2 size={16} />
        </button>
      </div>

      <div className="job-form-field">
        <label>
          Question text *
        </label>

        <input
          type="text"
          maxLength={300}
          value={question.question}
          onChange={(event) =>
            updateApplicationQuestion(question.localId, {
              question: event.target.value,
            })
          }
          placeholder="e.g. How many years of experience do you have?"
        />
      </div>

      <div className="job-form-field">
        <label>Answer type *</label>

        <select
          value={question.type}
          onChange={(event) =>
            changeApplicationQuestionType(
              question.localId,
              event.target.value
            )
          }
        >
          <option value="objective">
            Objective – Multiple choice
          </option>

          <option value="theory">
            Theory – Written answer
          </option>

          <option value="file">
            File upload
          </option>
        </select>
      </div>

      {question.type === "objective" && (
        <div className="job-question-options">

          <strong>Answer options</strong>

          {question.options.map((option, optionIndex) => (
            <div
              className="job-question-option"
              key={optionIndex}
            >
              <input
                type="text"
                maxLength={150}
                value={option}
                onChange={(event) =>
                  updateQuestionOption(
                    question.localId,
                    optionIndex,
                    event.target.value
                  )
                }
                placeholder={`Option ${optionIndex + 1}`}
              />

              <button
                type="button"
                disabled={question.options.length <= 2}
                onClick={() =>
                  removeQuestionOption(
                    question.localId,
                    optionIndex
                  )
                }
                aria-label={`Remove option ${optionIndex + 1}`}
              >
                <XCircle size={16} />
              </button>
            </div>
          ))}

          <button
            type="button"
            className="job-question-add-option"
            onClick={() => addQuestionOption(question.localId)}
            disabled={question.options.length >= 8}
          >
            <Plus size={15} />
            Add option
          </button>

        </div>
      )}

      {question.type === "theory" && (
        <p className="job-question-help">
          Applicants will see a text area where they can write
          their answer.
        </p>
      )}

      {question.type === "file" && (
        <p className="job-question-help">
          Applicants will be able to upload a PDF, Word document,
          text file, RTF or supported image.
        </p>
      )}

      <label className="job-question-required">
        <input
          type="checkbox"
          checked={question.required}
          onChange={(event) =>
            updateApplicationQuestion(question.localId, {
              required: event.target.checked,
            })
          }
        />

        <span>Applicant must answer this question</span>
      </label>

      <span className="job-question-required-label">
        {question.required ? "Required" : "Optional"}
      </span>
    </div>
  ))}

  <button
    type="button"
    className="job-question-add-button"
    onClick={addApplicationQuestion}
    disabled={form.applicationQuestions.length >= 15}
  >
    <Plus size={17} />
    Add application question
  </button>

  <p className="job-question-builder-footnote">
    You can publish a job without adding any questions.
    Applicants will only answer the questions you create.
  </p>

</div>

            <div className="job-form-field">
              <label htmlFor="job-deadline">
                Application deadline *
              </label>

              <input
                id="job-deadline"
                name="applicationDeadline"
                type="datetime-local"
                value={form.applicationDeadline}
                onChange={updateField}
                min={new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
                  .toISOString()
                  .slice(0, 16)}
                required
              />
            </div>

            <button
              className="job-submit-button"
              type="submit"
              disabled={isCreating}
            >
              {isCreating ? (
                <>
                  <LoaderCircle size={17} className="jobs-spin" />
                  Publishing...
                </>
              ) : (
                <>
                  <Plus size={17} />
                  Publish job
                </>
              )}
            </button>

            <p className="job-form-footnote">
              Published jobs become visible to individuals on Uplinka.
              You can close a job when applications are no longer accepted.
            </p>
          </form>

          <div className="business-job-list-panel">
            <div className="business-job-list-heading">
              <div>
                <h3>Your job listings</h3>
                <p>Jobs published by this business workspace.</p>
              </div>

              <span>{jobs.length}</span>
            </div>

            <div className="jobs-filter-row">
              {[
                { label: "All", value: "all" },
                { label: "Open", value: "open" },
                { label: "Closed", value: "closed" },
              ].map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  className={jobFilter === filter.value ? "active" : ""}
                  onClick={() => setJobFilter(filter.value)}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            {isLoading ? (
              <div className="jobs-empty-state">
                <LoaderCircle size={26} className="jobs-spin" />
                <p>Loading your jobs...</p>
              </div>
            ) : filteredJobs.length === 0 ? (
              <div className="jobs-empty-state">
                <BriefcaseBusiness size={30} />
                <h4>No jobs here yet</h4>
                <p>
                  Publish your first job using the form.
                </p>
              </div>
            ) : (
              <div className="business-job-list">
                {filteredJobs.map((job) => (
                  <article className="business-job-card" key={job.id}>
                    <div className="business-job-card-top">
                      <span className={`job-status status-${job.status}`}>
                        {job.status}
                      </span>

                      <strong>{job.salary || "Negotiable"}</strong>
                    </div>

                    <h4>{job.title}</h4>

                    <p className="business-job-category">
                      {job.category}
                    </p>

                    <div className="business-job-meta">
                      <span>{employmentLabels[job.employmentType]}</span>
                      <span>{workplaceLabels[job.workplaceType]}</span>
                      <span><MapPin size={14} /> {job.location}</span>
                    </div>

                    <p className="business-job-deadline">
                      <CalendarDays size={14} />
                      Apply before {formatDate(job.applicationDeadline)}
                    </p>

                    <button
                      type="button"
                      className="business-job-status-button"
                      disabled={updatingJobId === job.id}
                      onClick={() =>
                        handleJobStatus(
                          job,
                          job.status === "open" ? "closed" : "open"
                        )
                      }
                    >
                      {updatingJobId === job.id
                        ? "Updating..."
                        : job.status === "open"
                          ? "Close applications"
                          : "Reopen job"}
                    </button>
                  </article>
                ))}
              </div>
            )}
          </div>

        </div>
      )}

      {/* APPLICATIONS */}
      {activeTab === "applications" && (
        <section className="business-job-applications-panel">
          <div className="business-job-list-heading">
            <div>
              <h3>Job applications</h3>
              <p>Review candidates who have applied to your jobs.</p>
            </div>

            <span>{applications.length}</span>
          </div>

          <div className="jobs-filter-row">
            {[
              { label: "Pending", value: "pending" },
              { label: "Reviewing", value: "reviewing" },
              { label: "Shortlisted", value: "shortlisted" },
              { label: "Accepted", value: "accepted" },
              { label: "Rejected", value: "rejected" },
              { label: "All", value: "all" },
            ].map((filter) => (
              <button
                key={filter.value}
                type="button"
                className={
                  applicationFilter === filter.value ? "active" : ""
                }
                onClick={() => setApplicationFilter(filter.value)}
              >
                {filter.label}
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="jobs-empty-state">
              <LoaderCircle size={26} className="jobs-spin" />
              <p>Loading applications...</p>
            </div>
          ) : filteredApplications.length === 0 ? (
            <div className="jobs-empty-state">
              <Users size={30} />
              <h4>No applications found</h4>
              <p>
                Applications for your job listings will appear here.
              </p>
            </div>
          ) : (
            <div className="business-job-applications-list">
              {filteredApplications.map((application) => (
                <article
                  className="business-job-application-card"
                  key={application.id}
                >
                  <div className="business-job-application-top">
                    <div className="job-applicant-avatar">
                      <UserRound size={20} />
                    </div>

                    <div className="business-job-applicant-details">
                      <h4>{application.applicantName}</h4>
                      <p>
                        Applied for <strong>{application.jobTitle}</strong>
                      </p>
                    </div>

                    <span
                      className={`job-status status-${application.status}`}
                    >
                      {application.status}
                    </span>
                  </div>

                  <div className="job-applicant-contact">
                    {application.applicantEmail && (
                      <a href={`mailto:${application.applicantEmail}`}>
                        {application.applicantEmail}
                      </a>
                    )}

                    {application.applicantPhone && (
                      <span>{application.applicantPhone}</span>
                    )}
                  </div>

                  {application.applicantSkills && (
                    <p className="job-applicant-skills">
                      <strong>Skills:</strong> {application.applicantSkills}
                    </p>
                  )}

                  <div className="job-applicant-cover-letter">
                    <strong>Cover letter</strong>
                    <p>{application.coverLetter}</p>
                  </div>

                  <div className="job-applicant-links">
                    {application.resumeUrl && (
                      <a
                        href={application.resumeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View CV / Resume
                        <ExternalLink size={14} />
                      </a>
                    )}

                    {application.portfolioUrl && (
                      <a
                        href={application.portfolioUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View portfolio
                        <ExternalLink size={14} />
                      </a>
                    )}
                  </div>

                  {application.answers?.length > 0 && (
  <div className="job-application-answers">
    <h4>Application questions & answers</h4>

    {application.answers.map((answer) => (
      <div
        className="job-application-answer"
        key={answer.questionId}
      >
        <strong>{answer.questionText}</strong>

        {answer.type === "file" ? (
          answer.fileUrl ? (
            <a
              href={answer.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {answer.fileName || "View uploaded file"}
              <ExternalLink size={14} />
            </a>
          ) : (
            <p>No file uploaded.</p>
          )
        ) : (
          <p>{answer.answer || "No answer provided."}</p>
        )}

        <span>
          {answer.type === "objective"
            ? "Multiple choice"
            : answer.type === "theory"
              ? "Written response"
              : "File upload"}
        </span>
      </div>
    ))}
  </div>
)}

                  {application.reviewNote && (
                    <div className="job-review-note">
                      <strong>Previous review note</strong>
                      <p>{application.reviewNote}</p>
                    </div>
                  )}

                  <div className="job-application-footer">
                    <span>
                      Applied {formatDate(application.createdAt)}
                    </span>

                    {!["accepted", "rejected"].includes(
                      application.status
                    ) && (
                      <div className="job-review-actions">
                        {application.status === "pending" && (
                          <button
                            type="button"
                            disabled={reviewingId === application.id}
                            onClick={() =>
                              handleReview(application, "reviewing")
                            }
                          >
                            Reviewing
                          </button>
                        )}

                        {["pending", "reviewing"].includes(
                          application.status
                        ) && (
                          <button
                            type="button"
                            disabled={reviewingId === application.id}
                            onClick={() =>
                              handleReview(application, "shortlisted")
                            }
                          >
                            Shortlist
                          </button>
                        )}

                        <button
                          type="button"
                          className="is-accept"
                          disabled={reviewingId === application.id}
                          onClick={() =>
                            handleReview(application, "accepted")
                          }
                        >
                          Accept
                        </button>

                        <button
                          type="button"
                          className="is-reject"
                          disabled={reviewingId === application.id}
                          onClick={() =>
                            handleReview(application, "rejected")
                          }
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

    </section>
  );
}

export default BusinessJobsPage;

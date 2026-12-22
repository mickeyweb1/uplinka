import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BriefcaseBusiness,
  Search,
  MapPin,
  CalendarDays,
  Clock,
  Building2,
  ExternalLink,
  ArrowRight,
  CheckCircle2,
  XCircle,
  LoaderCircle,
  FileText,
  RefreshCw,
  UserRound,
} from "lucide-react";

import {
  getAvailableJobs,
  getMyJobApplications,
  applyForJob,
} from "../../data/jobs.js";

import "../../styles/jobs.css";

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

const statusLabels = {
  pending: "Application submitted",
  reviewing: "Under review",
  shortlisted: "Shortlisted",
  accepted: "Accepted",
  rejected: "Not selected",
};

const emptyApplication = {
  coverLetter: "",
  resumeUrl: "",
  portfolioUrl: "",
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

function IndividualJobsPage() {
  const [activeTab, setActiveTab] = useState("discover");

  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);

  const [search, setSearch] = useState("");

  const [isLoadingJobs, setIsLoadingJobs] = useState(true);
  const [isLoadingApplications, setIsLoadingApplications] = useState(true);

  const [jobError, setJobError] = useState("");
  const [applicationError, setApplicationError] = useState("");

  const [selectedJob, setSelectedJob] = useState(null);
  const [applicationForm, setApplicationForm] = useState({
    ...emptyApplication,
  });

  const [isApplying, setIsApplying] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadJobs = useCallback(async () => {
    setIsLoadingJobs(true);
    setJobError("");

    try {
      const result = await getAvailableJobs();
      setJobs(Array.isArray(result) ? result : []);
    } catch (err) {
      setJobError(err.message || "Unable to load available jobs.");
    } finally {
      setIsLoadingJobs(false);
    }
  }, []);

  const loadApplications = useCallback(async () => {
    setIsLoadingApplications(true);
    setApplicationError("");

    try {
      const result = await getMyJobApplications();

      setApplications(
        Array.isArray(result) ? result : []
      );
    } catch (err) {
      setApplicationError(
        err.message || "Unable to load your applications."
      );
    } finally {
      setIsLoadingApplications(false);
    }
  }, []);

  useEffect(() => {
    loadJobs();
    loadApplications();
  }, [loadJobs, loadApplications]);

  const activeApplications = useMemo(() => {
    return applications.filter(
      (application) => application.status !== "rejected"
    );
  }, [applications]);

  const appliedJobIds = useMemo(() => {
    return new Set(
      activeApplications.map((application) => application.jobId)
    );
  }, [activeApplications]);

  const discoverableJobs = useMemo(() => {
    const query = search.trim().toLowerCase();

    return jobs.filter((job) => {
      if (appliedJobIds.has(job.id)) return false;

      if (!query) return true;

      const searchable = [
        job.title,
        job.category,
        job.location,
        job.businessName,
        job.description,
        job.employmentType,
        job.workplaceType,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(query);
    });
  }, [jobs, search, appliedJobIds]);

  function openJob(job) {
    setSelectedJob(job);
    setApplicationForm({ ...emptyApplication });
    setError("");
    setSuccess("");
  }

  function closeJob() {
    if (isApplying) return;

    setSelectedJob(null);
    setApplicationForm({ ...emptyApplication });
  }

  function updateApplicationField(event) {
    const { name, value } = event.target;

    setApplicationForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleApply(event) {
    event.preventDefault();

    if (!selectedJob) return;

    setError("");
    setSuccess("");

    if (applicationForm.coverLetter.trim().length < 20) {
      setError(
        "Your cover letter must contain at least 20 characters."
      );
      return;
    }

    setIsApplying(true);

    try {
      await applyForJob({
        jobId: selectedJob.id,
        coverLetter: applicationForm.coverLetter.trim(),
        resumeUrl: applicationForm.resumeUrl.trim(),
        portfolioUrl: applicationForm.portfolioUrl.trim(),
      });

      setSelectedJob(null);
      setApplicationForm({ ...emptyApplication });

      setSuccess("Your job application has been submitted.");

      await Promise.all([
        loadJobs(),
        loadApplications(),
      ]);

      setActiveTab("applications");
    } catch (err) {
      setError(err.message || "Unable to submit your application.");
    } finally {
      setIsApplying(false);
    }
  }

  const pendingCount = applications.filter(
    (item) => ["pending", "reviewing"].includes(item.status)
  ).length;

  const shortlistedCount = applications.filter(
    (item) => item.status === "shortlisted"
  ).length;

  const acceptedCount = applications.filter(
    (item) => item.status === "accepted"
  ).length;

  return (
    <section className="individual-jobs-page">

      {/* HEADER */}
      <div className="jobs-page-heading">
        <div>
          <p className="dashboard-eyebrow">
            INDIVIDUAL WORKSPACE
          </p>

          <h2>Find a Job</h2>

          <p>
            Explore employment opportunities from businesses
            on Uplinka and track your applications.
          </p>
        </div>

        <button
          type="button"
          className="jobs-refresh-button"
          onClick={() => {
            loadJobs();
            loadApplications();
          }}
          disabled={isLoadingJobs || isLoadingApplications}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* APPLICATION SUMMARY */}
      <div className="individual-jobs-stats">
        <article>
          <FileText size={20} />
          <span>Total applications</span>
          <strong>
            {isLoadingApplications ? "..." : applications.length}
          </strong>
        </article>

        <article>
          <Clock size={20} />
          <span>Awaiting decision</span>
          <strong>
            {isLoadingApplications ? "..." : pendingCount}
          </strong>
        </article>

        <article>
          <UserRound size={20} />
          <span>Shortlisted</span>
          <strong>
            {isLoadingApplications ? "..." : shortlistedCount}
          </strong>
        </article>

        <article>
          <CheckCircle2 size={20} />
          <span>Accepted</span>
          <strong>
            {isLoadingApplications ? "..." : acceptedCount}
          </strong>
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

      {/* TABS */}
      <div className="jobs-tabs">
        <button
          type="button"
          className={activeTab === "discover" ? "active" : ""}
          onClick={() => {
            setActiveTab("discover");
            setError("");
            setSuccess("");
          }}
        >
          <Search size={17} />
          Discover Jobs
        </button>

        <button
          type="button"
          className={activeTab === "applications" ? "active" : ""}
          onClick={() => {
            setActiveTab("applications");
            setError("");
            setSuccess("");
          }}
        >
          <FileText size={17} />
          My Applications

          {pendingCount > 0 && (
            <span className="jobs-tab-count">{pendingCount}</span>
          )}
        </button>
      </div>

      {/* DISCOVER JOBS */}
      {activeTab === "discover" && (
        <section className="individual-job-discover-panel">

          <div className="individual-job-search">
            <Search size={18} />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search job title, category, location or business..."
              aria-label="Search jobs"
            />
          </div>

          <div className="individual-job-results-heading">
            <div>
              <h3>Available opportunities</h3>
              <p>
                {discoverableJobs.length} job
                {discoverableJobs.length === 1 ? "" : "s"} available
              </p>
            </div>
          </div>

          {isLoadingJobs ? (
            <div className="jobs-empty-state">
              <LoaderCircle size={27} className="jobs-spin" />
              <p>Finding available jobs...</p>
            </div>
          ) : jobError ? (
            <div className="jobs-empty-state is-error">
              <XCircle size={27} />
              <h4>Unable to load jobs</h4>
              <p>{jobError}</p>

              <button type="button" onClick={loadJobs}>
                Try again
              </button>
            </div>
          ) : discoverableJobs.length === 0 ? (
            <div className="jobs-empty-state">
              <BriefcaseBusiness size={30} />
              <h4>
                {search
                  ? "No matching jobs found"
                  : "No available jobs right now"}
              </h4>
              <p>
                {search
                  ? "Try another job title, category or location."
                  : "New job opportunities from Uplinka businesses will appear here."}
              </p>

              {search ? (
                <button type="button" onClick={() => setSearch("")}>
                  Clear search
                </button>
              ) : (
                <button type="button" onClick={loadJobs}>
                  Refresh jobs
                </button>
              )}
            </div>
          ) : (
            <div className="individual-job-grid">
              {discoverableJobs.map((job) => (
                <article className="individual-job-card" key={job.id}>
                  <div className="individual-job-card-top">
                    <span className="individual-job-category">
                      {job.category}
                    </span>

                    <span className="individual-job-type">
                      {employmentLabels[job.employmentType]}
                    </span>
                  </div>

                  <h4>{job.title}</h4>

                  <div className="individual-job-business">
                    <Building2 size={15} />
                    {job.businessName || "Uplinka business"}
                  </div>

                  <p className="individual-job-description">
                    {job.description}
                  </p>

                  <div className="individual-job-meta">
                    <span>
                      <MapPin size={14} />
                      {job.location}
                    </span>

                    <span>
                      {workplaceLabels[job.workplaceType]}
                    </span>
                  </div>

                  <div className="individual-job-salary">
                    {job.salary || "Negotiable"}
                  </div>

                  <div className="individual-job-deadline">
                    <CalendarDays size={14} />
                    Apply before {formatDate(job.applicationDeadline)}
                  </div>

                  <button
                    type="button"
                    className="individual-job-view-button"
                    onClick={() => openJob(job)}
                  >
                    View job and apply
                    <ArrowRight size={16} />
                  </button>
                </article>
              ))}
            </div>
          )}

        </section>
      )}

      {/* MY APPLICATIONS */}
      {activeTab === "applications" && (
        <section className="individual-job-applications-panel">

          <div className="individual-job-results-heading">
            <div>
              <h3>My job applications</h3>
              <p>Track the progress of each application.</p>
            </div>
          </div>

          {isLoadingApplications ? (
            <div className="jobs-empty-state">
              <LoaderCircle size={27} className="jobs-spin" />
              <p>Loading your applications...</p>
            </div>
          ) : applicationError ? (
            <div className="jobs-empty-state is-error">
              <XCircle size={27} />
              <h4>Unable to load applications</h4>
              <p>{applicationError}</p>

              <button type="button" onClick={loadApplications}>
                Try again
              </button>
            </div>
          ) : applications.length === 0 ? (
            <div className="jobs-empty-state">
              <FileText size={30} />
              <h4>No job applications yet</h4>
              <p>
                When you apply for a job, you will be able to track
                its status here.
              </p>

              <button
                type="button"
                onClick={() => setActiveTab("discover")}
              >
                Explore jobs
              </button>
            </div>
          ) : (
            <div className="individual-job-application-list">
              {applications.map((application) => (
                <article
                  className="individual-job-application-card"
                  key={application.id}
                >
                  <div className="individual-job-application-top">
                    <div>
                      <h4>{application.jobTitle || "Job listing"}</h4>

                      <p>
                        {application.businessName || "Uplinka business"}
                      </p>
                    </div>

                    <span
                      className={`job-status status-${application.status}`}
                    >
                      {statusLabels[application.status] ||
                        application.status}
                    </span>
                  </div>

                  {application.jobLocation && (
                    <p className="individual-job-application-location">
                      <MapPin size={14} />
                      {application.jobLocation}
                    </p>
                  )}

                  <div className="individual-job-application-letter">
                    <strong>Your cover letter</strong>
                    <p>{application.coverLetter}</p>
                  </div>

                  <div className="individual-job-applicant-links">
                    {application.resumeUrl && (
                      <a
                        href={application.resumeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View your CV / Resume
                        <ExternalLink size={14} />
                      </a>
                    )}

                    {application.portfolioUrl && (
                      <a
                        href={application.portfolioUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View your portfolio
                        <ExternalLink size={14} />
                      </a>
                    )}
                  </div>

                  {application.reviewNote && (
                    <div className="individual-job-review-note">
                      <strong>Employer's note</strong>
                      <p>{application.reviewNote}</p>
                    </div>
                  )}

                  <div className="individual-job-application-footer">
                    <span>
                      Applied {formatDate(application.createdAt)}
                    </span>

                    {application.reviewedAt && (
                      <span>
                        Updated {formatDate(application.reviewedAt)}
                      </span>
                    )}
                  </div>

                </article>
              ))}
            </div>
          )}

        </section>
      )}

      {/* JOB DETAILS / APPLICATION MODAL */}
      {selectedJob && (
        <div className="job-modal-layer">

          <button
            type="button"
            className="job-modal-backdrop"
            aria-label="Close job details"
            onClick={closeJob}
          />

          <section
            className="job-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="job-modal-title"
          >
            <div className="job-modal-heading">
              <div>
                <p className="dashboard-eyebrow">
                  JOB OPPORTUNITY
                </p>

                <h3 id="job-modal-title">
                  {selectedJob.title}
                </h3>

                <span>
                  <Building2 size={14} />
                  {selectedJob.businessName || "Uplinka business"}
                </span>
              </div>

              <button
                type="button"
                onClick={closeJob}
                disabled={isApplying}
                aria-label="Close"
              >
                <XCircle size={21} />
              </button>
            </div>

            <div className="job-modal-summary">
              <span>{employmentLabels[selectedJob.employmentType]}</span>
              <span>{workplaceLabels[selectedJob.workplaceType]}</span>
              <span><MapPin size={14} /> {selectedJob.location}</span>
            </div>

            <div className="job-modal-salary">
              <span>Compensation</span>
              <strong>{selectedJob.salary || "Negotiable"}</strong>
            </div>

            <div className="job-modal-section">
              <h4>Job description</h4>
              <p>{selectedJob.description}</p>
            </div>

            {selectedJob.responsibilities && (
              <div className="job-modal-section">
                <h4>Responsibilities</h4>
                <p>{selectedJob.responsibilities}</p>
              </div>
            )}

            <div className="job-modal-section">
              <h4>Requirements</h4>
              <p>{selectedJob.requirements}</p>
            </div>

            <div className="job-modal-deadline">
              <CalendarDays size={15} />
              Application deadline: {formatDate(selectedJob.applicationDeadline)}
            </div>

            <form
              className="job-application-form"
              onSubmit={handleApply}
            >
              <div>
                <h4>Apply for this job</h4>
                <p>
                  Introduce yourself and explain why you're suitable
                  for the role.
                </p>
              </div>

              <label htmlFor="job-cover-letter">
                Cover letter *
              </label>

              <textarea
                id="job-cover-letter"
                name="coverLetter"
                rows={5}
                maxLength={3000}
                minLength={20}
                value={applicationForm.coverLetter}
                onChange={updateApplicationField}
                placeholder="Write your application..."
                required
              />

              <label htmlFor="job-resume-url">
                CV / Resume link (optional)
              </label>

              <input
                id="job-resume-url"
                name="resumeUrl"
                type="url"
                maxLength={1000}
                value={applicationForm.resumeUrl}
                onChange={updateApplicationField}
                placeholder="https://..."
              />

              <label htmlFor="job-portfolio-url">
                Portfolio link (optional)
              </label>

              <input
                id="job-portfolio-url"
                name="portfolioUrl"
                type="url"
                maxLength={1000}
                value={applicationForm.portfolioUrl}
                onChange={updateApplicationField}
                placeholder="https://..."
              />

              <button
                type="submit"
                className="job-apply-submit"
                disabled={isApplying}
              >
                {isApplying ? (
                  <>
                    <LoaderCircle size={17} className="jobs-spin" />
                    Submitting application...
                  </>
                ) : (
                  <>
                    Submit application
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

export default IndividualJobsPage;

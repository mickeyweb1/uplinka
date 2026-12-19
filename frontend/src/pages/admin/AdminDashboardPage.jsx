
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { useAdminAuth } from '../../context/AdminAuthContext.jsx'
import AdminUsersPanel from '../../components/admin/AdminUsersPanel.jsx'
import { apiRequest } from '../../services/api.js'
import AdminSellerApplicationsPanel from "../../components/admin/AdminSellerApplicationsPanel.jsx";
import AdminCampaignReviewsPanel from "../../components/admin/AdminCampaignReviewsPanel.jsx";
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  Flag,
  GraduationCap,
  LayoutDashboard,
  PackageCheck,
  Search,
  Settings,
  ShieldCheck,
  Store,
  Users,
  XCircle,
  Megaphone,
} from 'lucide-react'

const navigation = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'sellers', label: 'Seller applications', icon: Store },
  { id: 'products', label: 'Product reviews', icon: PackageCheck },
  { id: 'complaints', label: 'Complaints', icon: Flag },
  { id: 'instructors', label: 'Instructor requests', icon: GraduationCap },
  { id: "campaigns", label: "Campaign reviews", icon: Megaphone },
  { id: 'academy', label: 'Academy', icon: BookOpen },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'settings', label: 'Platform settings', icon: Settings },
]

const initialSellers = [
  {
    id: 'SELL-001',
    name: 'Northstar Electronics',
    secondary: 'Electronics · Lagos',
    evidence: 'Business documents and store photographs submitted.',
    date: '17 Dec 2026',
    status: 'Pending',
  },
  {
    id: 'SELL-002',
    name: 'Kulture Clothing',
    secondary: 'Fashion · Ogun',
    evidence: 'Business profile and product samples submitted.',
    date: '16 Dec 2026',
    status: 'Pending',
  },
]

const initialProducts = [
  {
    id: 'PROD-001',
    name: 'Wireless Headphones',
    secondary: 'Northstar Electronics · Electronics',
    evidence: 'Product photos and description submitted.',
    date: '17 Dec 2026',
    status: 'Pending',
  },
  {
    id: 'PROD-002',
    name: 'Classic Sneakers',
    secondary: 'Kulture Clothing · Fashion',
    evidence: 'Product photos and price information submitted.',
    date: '16 Dec 2026',
    status: 'Pending',
  },
]

const initialComplaints = [
  {
    id: 'CASE-001',
    name: 'Delivery dispute',
    secondary: 'Customer report · Kulture Clothing',
    evidence: 'Customer says an order was not delivered as expected.',
    date: '17 Dec 2026',
    status: 'New',
  },
]

const initialInstructors = [
  {
    id: 'TEACH-001',
    name: 'Sample Instructor One',
    secondary: 'Coding · 3 years of experience',
    evidence: 'Portfolio and teaching experience submitted.',
    date: '17 Dec 2026',
    status: 'Pending',
  },
  {
    id: 'TEACH-002',
    name: 'Sample Instructor Two',
    secondary: 'Digital Marketing · 2 years of experience',
    evidence: 'Work samples and proposed course outline submitted.',
    date: '15 Dec 2026',
    status: 'Pending',
  },
]

function statusClass(status) {
  return status.toLowerCase().replaceAll(' ', '-')
}

function ReviewSection({
  title,
  description,
  records,
  query,
  kind,
  onAction,
  emptyMessage,
}) {
  const filteredRecords = records.filter((record) => {
    const searchable = [
      record.id,
      record.name,
      record.secondary,
      record.evidence,
      record.status,
    ].join(' ').toLowerCase()

    return searchable.includes(query.toLowerCase())
  })

  function getActions(record) {
    if (kind === 'complaints') {
      if (record.status === 'New') {
        return [
          { label: 'Start review', status: 'Under review', style: 'secondary' },
        ]
      }

      if (record.status === 'Under review') {
        return [
          { label: 'Confirm issue', status: 'Confirmed', style: 'success' },
          { label: 'Not upheld', status: 'Not upheld', style: 'danger' },
        ]
      }

      return []
    }

    if (record.status !== 'Pending') return []

    return [
      { label: 'Approve', status: 'Approved', style: 'success' },
      { label: 'Reject', status: 'Rejected', style: 'danger' },
    ]
  }

  return (
    <section className="admin-content-section">
      <div className="admin-section-heading">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>

        <span className="admin-section-count">
          {filteredRecords.length} shown
        </span>
      </div>

      {filteredRecords.length > 0 ? (
        <div className="admin-review-list">
          {filteredRecords.map((record) => (
            <article className="admin-review-card" key={record.id}>
              <div className="admin-review-card__top">
                <span className="admin-record-id">{record.id}</span>
                <span
                  className={`admin-status admin-status--${statusClass(record.status)}`}
                >
                  {record.status}
                </span>
              </div>

              <div className="admin-review-card__body">
                <div>
                  <h3>{record.name}</h3>
                  <p className="admin-review-card__secondary">
                    {record.secondary}
                  </p>
                  <p className="admin-review-card__evidence">
                    {record.evidence}
                  </p>
                  <span className="admin-review-card__date">
                    <Clock3 size={13} />
                    Submitted {record.date}
                  </span>
                </div>

                <div className="admin-review-card__actions">
                  {getActions(record).map((action) => (
                    <button
                      key={action.status}
                      type="button"
                      className={`admin-action-button admin-action-button--${action.style}`}
                      onClick={() => onAction(record.id, action.status)}
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="admin-empty-state">
          <CheckCircle2 size={27} />
          <h3>Nothing to review here</h3>
          <p>{emptyMessage}</p>
        </div>
      )}
    </section>
  )
}

function AdminDashboardPage() {

  const [overviewStats, setOverviewStats] = useState(null)
const [overviewLoading, setOverviewLoading] = useState(true)
const [overviewError, setOverviewError] = useState("")
const [campaignPendingCount, setCampaignPendingCount] = useState(0);

useEffect(() => {
  let cancelled = false

  const loadOverview = async () => {
    try {
      const result = await apiRequest(
        "/api/admin/dashboard/overview"
      )

      if (!cancelled) {
        setOverviewStats(result.stats)
      }
    } catch (error) {
      if (!cancelled) {
        setOverviewError(error.message)
      }
    } finally {
      if (!cancelled) {
        setOverviewLoading(false)
      }
    }
  }

  loadOverview()

  return () => {
    cancelled = true
  }
}, [])

  useEffect(() => {
  let cancelled = false;

  const loadPendingCampaignCount = async () => {
    try {
      const result = await apiRequest(
        "/api/admin/campaigns?status=pending&limit=1"
      );

      if (!cancelled) {
        setCampaignPendingCount(
          result.pagination?.total || 0
        );
      }
    } catch (error) {
      console.error(
        "Unable to load campaign count:",
        error.message
      );
    }
  };

  loadPendingCampaignCount();

  window.addEventListener(
    "uplinka:campaigns-updated",
    loadPendingCampaignCount
  );

  return () => {
    cancelled = true;

    window.removeEventListener(
      "uplinka:campaigns-updated",
      loadPendingCampaignCount
    );
  };
}, []);

useEffect(() => {
  let cancelled = false;

  const loadPendingSellerCount = async () => {
    try {
      const result = await apiRequest(
        "/api/admin/seller-applications?status=pending&limit=1"
      );

      if (!cancelled) {
        setSellerPendingCount(result.pagination.total);
      }
    } catch (error) {
      console.error("Unable to load pending seller count:", error.message);
    }
  };

  loadPendingSellerCount();

  const refreshCount = () => loadPendingSellerCount();

  window.addEventListener(
    "uplinka:seller-applications-updated",
    refreshCount
  );

  return () => {
    cancelled = true;

    window.removeEventListener(
      "uplinka:seller-applications-updated",
      refreshCount
    );
  };
}, []);

    const { admin, logout } = useAdminAuth()
  const navigate = useNavigate()
  const [loggingOut, setLoggingOut] = useState(false)

  const adminInitial = (admin?.name || admin?.email || 'A')
    .charAt(0)
    .toUpperCase()

  async function handleLogout() {
    setLoggingOut(true)

    try {
      await logout()
    } finally {
      navigate('/admin/login', { replace: true })
    }
  }

  const [activeSection, setActiveSection] = useState('overview')
  const [search, setSearch] = useState('')
  const [notice, setNotice] = useState('')

  const [sellers, setSellers] = useState(initialSellers)
  const [products, setProducts] = useState(initialProducts)
  const [complaints, setComplaints] = useState(initialComplaints)
  const [instructors, setInstructors] = useState(initialInstructors)

  const activeNavigation = navigation.find(
    (item) => item.id === activeSection
  )

  const pendingCounts = useMemo(() => ({
    sellers: sellerPendingCount,
    campaigns: campaignPendingCount,
    products: products.filter((item) => item.status === 'Pending').length,
    complaints: complaints.filter(
      (item) => item.status === 'New' || item.status === 'Under review'
    ).length,
    instructors: instructors.filter(
      (item) => item.status === 'Pending'
    ).length,
}), [
  sellerPendingCount,
  campaignPendingCount,
  products,
  complaints,
  instructors,
]);

  const totalPending =
  pendingCounts.sellers +
  pendingCounts.campaigns +
  pendingCounts.products +
  pendingCounts.complaints +
  pendingCounts.instructors;

  function updateRecord(setter, id, status, label) {
    setter((current) =>
      current.map((record) =>
        record.id === id
          ? { ...record, status }
          : record
      )
    )

    setNotice(
      `${label} updated to "${status}". This is a preview action and has not been saved to a server.`
    )
  }

  function handleReviewAction(section, id, status) {
    if (section === 'sellers') {
      updateRecord(setSellers, id, status, 'Seller application')
    } else if (section === 'products') {
      updateRecord(setProducts, id, status, 'Product review')
    } else if (section === 'complaints') {
      updateRecord(setComplaints, id, status, 'Complaint')
    } else if (section === 'instructors') {
      updateRecord(setInstructors, id, status, 'Instructor request')
    }
  }

  function openSection(section) {
    setActiveSection(section)
    setSearch('')
    setNotice('')
  }

  return (
    <div className="admin-preview">
      <aside className="admin-sidebar">
        <Link to="/" className="admin-brand">
          <span className="admin-brand__mark">U</span>
          <span>
            <strong>Uplinka</strong>
            <small>ADMINISTRATION</small>
          </span>
        </Link>

        <div className="admin-sidebar__label">
          PLATFORM MANAGEMENT
        </div>

        <nav className="admin-sidebar__nav" aria-label="Admin navigation">
          {navigation.map((item) => {
            const Icon = item.icon

            return (
              <button
                key={item.id}
                type="button"
                className={`admin-nav-link ${
                  activeSection === item.id ? 'is-active' : ''
                }`}
                onClick={() => openSection(item.id)}
              >
                <Icon size={18} />
                <span>{item.label}</span>

                {item.id === 'overview' && totalPending > 0 && (
                  <span className="admin-nav-badge">
                    {totalPending}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="admin-sidebar__bottom">
          <div className="admin-user-card">
            <div className="admin-user-avatar">{adminInitial}</div>

<div>
  <strong>{admin?.name || 'Administrator'}</strong>
  <span>{admin?.email || 'Admin account'}</span>
</div>
          </div>

          <Link to="/" className="admin-back-link">
            <ArrowUpRight size={16} />
            Back to website
          </Link>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="admin-topbar__eyebrow">
              UPLINKA / ADMIN
            </span>
            <h1>{activeNavigation?.label || 'Overview'}</h1>
          </div>

          <div className="admin-topbar__right">
  <span className="admin-preview-tag">
    SAMPLE DATA
  </span>

  <div className="admin-topbar__avatar">
    {adminInitial}
  </div>

  <button
    type="button"
    className="admin-logout-button"
    onClick={handleLogout}
    disabled={loggingOut}
  >
    <LogOut size={15} />
    {loggingOut ? 'Signing out...' : 'Logout'}
  </button>
</div>

        </header>

        <div className="admin-page-content">
          <div className="admin-preview-warning">
            <AlertTriangle size={19} />
            <p>
              <strong>Preview dashboard.</strong> The records below are
              LIVE + PREVIEW. Actions only change this page temporarily and
              reset when it refreshes. No real accounts or applications
              are being managed.
            </p>
          </div>

          {notice && (
            <div className="admin-action-notice" role="status">
              <CheckCircle2 size={17} />
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice('')}
                aria-label="Dismiss message"
              >
                <XCircle size={17} />
              </button>
            </div>
          )}

          {activeSection !== 'overview' && (
            <div className="admin-search">
              <Search size={18} />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={`Search ${activeNavigation?.label.toLowerCase()}...`}
                aria-label={`Search ${activeNavigation?.label}`}
              />
            </div>
          )}

          {activeSection === 'overview' && (
            <>
              <section className="admin-welcome">
                <div>
                  <span className="admin-welcome__eyebrow">
                    PLATFORM CONTROL CENTRE
                  </span>
                  <h2>Welcome to Uplinka Administration</h2>
                  <p>
                    Manage business applications, marketplace reviews,
                    customer reports and Academy instructors from one place.
                  </p>
                </div>

                <div className="admin-welcome__icon">
                  <ShieldCheck size={34} />
                </div>
              </section>

{overviewError && (
  <div className="admin-preview-warning" role="alert">
    <AlertTriangle size={19} />
    <p>{overviewError}</p>
  </div>
)}

<section className="admin-stats-grid">

  <article className="admin-stat-card">
    <span className="admin-stat-card__icon is-green">
      <Users size={19} />
    </span>

    <span className="admin-stat-card__label">
      Registered accounts
    </span>

    <strong>
      {overviewLoading ? "..." : overviewStats?.totalAccounts ?? 0}
    </strong>

    <small>Individual and Business accounts</small>
  </article>

  <article className="admin-stat-card">
    <span className="admin-stat-card__icon is-blue">
      <Users size={19} />
    </span>

    <span className="admin-stat-card__label">
      Individual accounts
    </span>

    <strong>
      {overviewLoading ? "..." : overviewStats?.individualAccounts ?? 0}
    </strong>

    <small>Registered individuals</small>
  </article>

  <article className="admin-stat-card">
    <span className="admin-stat-card__icon is-orange">
      <Store size={19} />
    </span>

    <span className="admin-stat-card__label">
      Business accounts
    </span>

    <strong>
      {overviewLoading ? "..." : overviewStats?.businessAccounts ?? 0}
    </strong>

    <small>Registered businesses</small>
  </article>

  <article className="admin-stat-card">
    <span className="admin-stat-card__icon is-purple">
      <ShieldCheck size={19} />
    </span>

    <span className="admin-stat-card__label">
      Active accounts
    </span>

    <strong>
      {overviewLoading ? "..." : overviewStats?.activeAccounts ?? 0}
    </strong>

    <small>Accounts currently active</small>
  </article>

</section>

              <section className="admin-overview-grid">
                <div className="admin-panel">
                  <div className="admin-panel__heading">
                    <div>
                      <h3>Needs your attention</h3>
                      <p>Sample review queues</p>
                    </div>
                    <span className="admin-panel__count">
                      {totalPending}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="admin-quick-link"
                    onClick={() => openSection('sellers')}
                  >
                    <span className="admin-quick-link__icon">
                      <Store size={18} />
                    </span>
                    <span>
                      <strong>Seller applications</strong>
                      <small>{pendingCounts.sellers} waiting for review</small>
                      <button
  type="button"
  className="admin-quick-link"
  onClick={() => openSection("campaigns")}
>
  <span className="admin-quick-link__icon">
    <Megaphone size={18} />
  </span>

  <span>
    <strong>Campaign reviews</strong>
    <small>
      {pendingCounts.campaigns} waiting for review
    </small>
  </span>

  <ArrowUpRight size={17} />
</button>
                    </span>
                    <ArrowUpRight size={17} />
                  </button>

                  <button
                    type="button"
                    className="admin-quick-link"
                    onClick={() => openSection('products')}
                  >
                    <span className="admin-quick-link__icon">
                      <PackageCheck size={18} />
                    </span>
                    <span>
                      <strong>Product reviews</strong>
                      <small>{pendingCounts.products} waiting for review</small>
                    </span>
                    <ArrowUpRight size={17} />
                  </button>

                  <button
                    type="button"
                    className="admin-quick-link"
                    onClick={() => openSection('complaints')}
                  >
                    <span className="admin-quick-link__icon">
                      <Flag size={18} />
                    </span>
                    <span>
                      <strong>Customer complaints</strong>
                      <small>{pendingCounts.complaints} need attention</small>
                    </span>
                    <ArrowUpRight size={17} />
                  </button>

                  <button
                    type="button"
                    className="admin-quick-link"
                    onClick={() => openSection('instructors')}
                  >
                    <span className="admin-quick-link__icon">
                      <GraduationCap size={18} />
                    </span>
                    <span>
                      <strong>Instructor applications</strong>
                      <small>{pendingCounts.instructors} waiting for review</small>
                    </span>
                    <ArrowUpRight size={17} />
                  </button>
                </div>

                <div className="admin-panel admin-principles-panel">
                  <div className="admin-panel__heading">
                    <div>
                      <h3>Platform responsibilities</h3>
                      <p>Core administration areas</p>
                    </div>
                    <ShieldCheck size={21} />
                  </div>

                  <div className="admin-principle">
                    <CheckCircle2 size={17} />
                    <span>
                      <strong>Verify sellers</strong>
                      <small>Review business details and evidence.</small>
                    </span>
                  </div>

                  <div className="admin-principle">
                    <CheckCircle2 size={17} />
                    <span>
                      <strong>Protect customers</strong>
                      <small>Investigate complaints fairly.</small>
                    </span>
                  </div>

                  <div className="admin-principle">
                    <CheckCircle2 size={17} />
                    <span>
                      <strong>Review instructors</strong>
                      <small>Check qualifications and teaching plans.</small>
                    </span>
                  </div>

                  <div className="admin-principle">
                    <CheckCircle2 size={17} />
                    <span>
                      <strong>Maintain quality</strong>
                      <small>Monitor listings and platform activity.</small>
                    </span>
                  </div>
                </div>
              </section>
            </>
          )}

{activeSection === "sellers" && (
  <AdminSellerApplicationsPanel search={search} />
)}

{activeSection === "campaigns" && (
  <AdminCampaignReviewsPanel search={search} />
)}

          {activeSection === 'products' && (
            <ReviewSection
              title="Product submissions"
              description="Review product information and evidence before listings become visible to customers."
              records={products}
              query={search}
              kind="products"
              onAction={(id, status) =>
                handleReviewAction('products', id, status)
              }
              emptyMessage="There are no product submissions matching this search."
            />
          )}

          {activeSection === 'complaints' && (
            <ReviewSection
              title="Customer complaints"
              description="Review reports carefully. A complaint should be investigated before a seller's trust rating is affected."
              records={complaints}
              query={search}
              kind="complaints"
              onAction={(id, status) =>
                handleReviewAction('complaints', id, status)
              }
              emptyMessage="There are no complaints matching this search."
            />
          )}

          {activeSection === 'instructors' && (
            <ReviewSection
              title="Instructor applications"
              description="Review people who want to teach courses or host live classes in Uplinka Academy."
              records={instructors}
              query={search}
              kind="instructors"
              onAction={(id, status) =>
                handleReviewAction('instructors', id, status)
              }
              emptyMessage="There are no instructor applications matching this search."
            />
          )}

          {activeSection === 'academy' && (
            <section className="admin-content-section">
              <div className="admin-section-heading">
                <div>
                  <h2>Uplinka Academy</h2>
                  <p>
                    Manage learning paths, lessons, assessments and live classes.
                  </p>
                </div>
              </div>

              <div className="admin-feature-grid">
                {[
                  ['Learning paths', 'Create and organise skill categories.'],
                  ['Video lessons', 'Organise approved YouTube lessons into levels.'],
                  ['Assessments', 'Set quizzes and passing requirements.'],
                  ['Live classes', 'Monitor instructor-led classes and schedules.'],
                ].map(([title, description]) => (
                  <article className="admin-feature-card" key={title}>
                    <BookOpen size={21} />
                    <h3>{title}</h3>
                    <p>{description}</p>
                    <span>Management tools coming next</span>
                  </article>
                ))}
              </div>
            </section>
          )}

{activeSection === 'users' && (
  <AdminUsersPanel search={search} />
)}

          {activeSection === 'settings' && (
            <section className="admin-content-section">
              <div className="admin-section-heading">
                <div>
                  <h2>Platform settings</h2>
                  <p>
                    Policies and controls that will govern Uplinka.
                  </p>
                </div>
              </div>

              <div className="admin-feature-grid">
                <article className="admin-feature-card">
                  <ShieldCheck size={21} />
                  <h3>Seller trust policy</h3>
                  <p>
                    Define seller ratings, review frequency and consequences
                    for confirmed violations.
                  </p>
                  <span>Policy configuration coming next</span>
                </article>

                <article className="admin-feature-card">
                  <Flag size={21} />
                  <h3>Complaint policy</h3>
                  <p>
                    Define evidence requirements, response periods and appeals.
                  </p>
                  <span>Policy configuration coming next</span>
                </article>

                <article className="admin-feature-card">
                  <GraduationCap size={21} />
                  <h3>Instructor standards</h3>
                  <p>
                    Define instructor verification and class quality standards.
                  </p>
                  <span>Policy configuration coming next</span>
                </article>
              </div>
            </section>
          )}

          <footer className="admin-footer">
            <span>Uplinka Administration Preview</span>
            <span>Frontend prototype · No live records connected</span>
          </footer>
        </div>
      </main>
    </div>
  )
}

export default AdminDashboardPage

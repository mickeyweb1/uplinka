import { ArrowRight, BriefcaseBusiness, CheckCircle2, Megaphone, ShoppingBag, Store, UsersRound } from 'lucide-react'
import PublicLayout from '../../layouts/PublicLayout.jsx'
import Button from '../../components/common/Button.jsx'

const opportunities = [
  { icon: Megaphone, title: 'Promote products', text: 'Discover products you believe in and earn commissions from successful referrals.' },
  { icon: BriefcaseBusiness, title: 'Find paid work', text: 'Apply for jobs and complete practical tasks that match your skills.' },
  { icon: Store, title: 'Grow your business', text: 'Connect with promoters and talent ready to help your organisation grow.' },
]

const categories = [
  'Social media promotion',
  'Customer support',
  'Sales and marketing',
  'Technology',
  'Community management',
  'Creative services',
]

const stats = [
  { value: '2', label: 'Clear account types' },
  { value: '36+', label: 'States to reach' },
  { value: '1', label: 'Unified ecosystem' },
]

function HomePage() {
  return (
    <PublicLayout>
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="section-eyebrow">Nigeria's opportunity network</p>
            <h1>Make room for <span>your next opportunity.</span></h1>
            <p className="hero-lead">Bridge connects businesses with ambitious people ready to promote products, complete tasks and build meaningful careers.</p>
            <div className="hero-actions">
              <Button to="/signup">Get started <ArrowRight size={18} /></Button>
              <Button to="/login" variant="secondary">Log in</Button>
            </div>
            <p className="hero-note">One account for promoters and job seekers.</p>
          </div>
          <div className="hero-panel" aria-label="Opportunity overview">
            <div className="hero-panel__top">
              <span>Opportunity hub</span>
              <span className="live-dot">Active</span>
            </div>
            <div className="opportunity-card opportunity-card--featured">
              <span className="opportunity-card__tag">Featured</span>
              <h3>Promote a lifestyle brand</h3>
              <p>Social promotion · Commission</p>
              <strong>Earn up to ₦150,000</strong>
            </div>
            <div className="opportunity-card">
              <div>
                <h3>Community coordinator</h3>
                <p>Lagos · Part-time</p>
              </div>
              <ArrowRight size={18} />
            </div>
            <div className="opportunity-card">
              <div>
                <h3>Customer support task</h3>
                <p>Remote · Paid task</p>
              </div>
              <ArrowRight size={18} />
            </div>
          </div>
        </div>
      </section>

      <section className="opportunities-section" id="opportunities">
        <div className="container">
          <div className="section-heading">
            <p className="section-eyebrow">Built for progress</p>
            <h2>One ecosystem. More ways forward.</h2>
          </div>
          <div className="feature-grid">
            {opportunities.map(({ icon: Icon, title, text }) => (
              <article className="feature-card" key={title}>
                <span className="feature-card__icon"><Icon size={24} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="audience-section">
        <div className="container audience-grid">
          <article className="audience-card audience-card--business">
            <span className="audience-card__label">For businesses</span>
            <h2>Turn your next idea into real momentum.</h2>
            <p>Find promoters and skilled people who can help you launch campaigns, serve customers and complete important work.</p>
            <ul>
              <li><CheckCircle2 size={18} /> Create and manage business opportunities</li>
              <li><CheckCircle2 size={18} /> Reach motivated people across Nigeria</li>
              <li><CheckCircle2 size={18} /> Build a community around your brand</li>
            </ul>
            <Button to="/signup/business" variant="secondary">Create a business account <ArrowRight size={18} /></Button>
          </article>

          <article className="audience-card audience-card--individual">
            <span className="audience-card__label">For individuals</span>
            <h2>Find work that fits your ambition.</h2>
            <p>Use one profile to discover product promotion opportunities, paid tasks and jobs from organisations across the country.</p>
            <ul>
              <li><CheckCircle2 size={18} /> Promote products and earn commissions</li>
              <li><CheckCircle2 size={18} /> Apply for jobs and paid tasks</li>
              <li><CheckCircle2 size={18} /> Grow skills and professional access</li>
            </ul>
            <Button to="/signup/individual">Create an individual account <ArrowRight size={18} /></Button>
          </article>
        </div>
      </section>

      <section className="categories-section">
        <div className="container">
          <div className="section-heading section-heading--center">
            <p className="section-eyebrow">Explore opportunity</p>
            <h2>Skills and interests meet real needs.</h2>
            <p>Browse future opportunities by the work and interests that match you.</p>
          </div>
          <div className="category-grid">
            {categories.map((category) => (
              <div className="category-chip" key={category}>
                <ShoppingBag size={17} />
                <span>{category}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="how-section" id="how-it-works">
        <div className="container how-grid">
          <div>
            <p className="section-eyebrow">Simple from the start</p>
            <h2>Choose your path and start connecting.</h2>
          </div>
          <div className="steps">
            <div><span>01</span><p>Create the account that fits you.</p></div>
            <div><span>02</span><p>Complete your profile and interests.</p></div>
            <div><span>03</span><p>Discover opportunities and take action.</p></div>
          </div>
        </div>
      </section>

      <section className="stats-section">
        <div className="container stats-grid">
          {stats.map((stat) => (
            <div className="stat" key={stat.label}>
              <strong>{stat.value}</strong>
              <span>{stat.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="trust-section">
        <div className="container trust-grid">
          <div>
            <p className="section-eyebrow">Designed for trust</p>
            <h2>Clear expectations. Real connections.</h2>
          </div>
          <div className="trust-content">
            <p>Bridge is being built around simple profiles, focused opportunity details and transparent account types. Every experience should help people understand what is available and how to participate.</p>
            <div className="trust-points">
              <span><UsersRound size={20} /> People-first profiles</span>
              <span><BriefcaseBusiness size={20} /> Practical opportunities</span>
              <span><Store size={20} /> Business-ready growth</span>
            </div>
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div className="container cta-card">
          <div>
            <p className="section-eyebrow">Your next step starts here</p>
            <h2>Ready to find or create opportunity?</h2>
          </div>
          <div className="cta-actions">
            <Button to="/signup">Join Bridge <ArrowRight size={18} /></Button>
            <Button to="/login" variant="secondary">Log in</Button>
          </div>
        </div>
      </section>
    </PublicLayout>
  )
}

export default HomePage

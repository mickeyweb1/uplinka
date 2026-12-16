import { ArrowRight, BriefcaseBusiness, Megaphone, Store } from 'lucide-react'
import PublicLayout from '../../layouts/PublicLayout.jsx'
import Button from '../../components/common/Button.jsx'

const opportunities = [
  { icon: Megaphone, title: 'Promote products', text: 'Discover products you believe in and earn commissions from successful referrals.' },
  { icon: BriefcaseBusiness, title: 'Find paid work', text: 'Apply for jobs and complete practical tasks that match your skills.' },
  { icon: Store, title: 'Grow your business', text: 'Connect with promoters and talent ready to help your organisation grow.' },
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
    </PublicLayout>
  )
}

export default HomePage

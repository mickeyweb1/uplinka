import {
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  ClipboardList,
  Eye,
  Handshake,
  Layers,
  MapPin,
  Megaphone,
  Rocket,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  UserPlus,
  UsersRound,
} from 'lucide-react'
import PublicLayout from '../../layouts/PublicLayout.jsx'
import Button from '../../components/common/Button.jsx'
import Reveal, { MediaBackdrop, MediaImage } from '../../components/common/Reveal.jsx'

const categories = [
  'Social media promotion',
  'Customer support',
  'Sales and marketing',
  'Technology',
  'Community management',
  'Creative services',
  'Content writing',
  'Delivery and logistics',
  'Events and outreach',
  'Training and education',
]

const stats = [
  { value: '2', label: 'account types: Individual and Business' },
  { value: '4', label: 'ways to take part: promote, refer, task, work' },
  { value: '1', label: 'profile that carries across every opportunity' },
  { value: '36 + FCT', label: 'states we are building to reach' },
]

const opportunityTypes = [
  {
    icon: Megaphone,
    title: 'Product promotion',
    text: 'Promote products and services under campaign terms you can read before you join.',
  },
  {
    icon: Handshake,
    title: 'Referrals',
    text: 'Introduce customers to a business and be rewarded when the lead qualifies.',
  },
  {
    icon: ClipboardList,
    title: 'Paid tasks',
    text: 'Take on focused pieces of work with clear requirements, deadlines and pay.',
  },
  {
    icon: BriefcaseBusiness,
    title: 'Jobs',
    text: 'Apply to roles from businesses and organisations using your individual profile.',
  },
]

const steps = [
  { icon: UserPlus, title: 'Create the account that fits', text: 'Pick Individual or Business. Schools, NGOs and associations register as Business.' },
  { icon: Search, title: 'Complete your profile', text: 'Add your skills, interests or business details once, then reuse them everywhere.' },
  { icon: Rocket, title: 'Discover and act', text: 'Read the terms, apply or publish, and follow the stated process through to payment.' },
]

const principles = [
  { icon: Eye, title: 'Terms before commitment', text: 'Requirements and payment terms are meant to be visible before anyone applies.' },
  { icon: Layers, title: 'One profile, many routes', text: 'You should not rebuild yourself for every campaign, task or job.' },
  { icon: MapPin, title: 'Built for Nigeria', text: 'Designed around how Nigerian businesses, promoters and job seekers already work.' },
  { icon: ShieldCheck, title: 'Honest about progress', text: 'Features are only described as available once they are built and tested.' },
]

const faqs = [
  {
    q: 'What is Uplinka?',
    a: 'Uplinka is a platform being built to connect Nigerian businesses and individuals through product promotion, referrals, paid tasks and jobs.',
  },
  {
    q: 'Are the listings on this page real?',
    a: 'No. The listings shown on the homepage are examples that illustrate how opportunities will look. They are not live campaigns or vacancies.',
  },
  {
    q: 'Which account should I choose?',
    a: 'Choose Individual if you want to find promotion opportunities, paid tasks or jobs. Choose Business if you want to list products, run campaigns or recruit.',
  },
  {
    q: 'Can schools, NGOs and associations join?',
    a: 'Yes. Organisations register through the Business account and describe their activities in their profile.',
  },
]

const moments = [
  {
    icon: Megaphone,
    title: 'Promote',
    text: 'Share products you believe in, with the terms in front of you from the start.',
    src: '/media/promote.jpg',
  },
  {
    icon: BriefcaseBusiness,
    title: 'Work',
    text: 'Pick up paid tasks and jobs that match your skills, using one profile.',
    src: '/media/work.jpg',
  },
  {
    icon: Store,
    title: 'Grow',
    text: 'Reach promoters, customers and talent who can help your business move.',
    src: '/media/grow.jpg',
  },
]

// Subtle 3D tilt on the hero panel (mouse only)
function handleTilt(event) {
  if (event.pointerType !== 'mouse') return
  const rect = event.currentTarget.getBoundingClientRect()
  const x = (event.clientX - rect.left) / rect.width - 0.5
  const y = (event.clientY - rect.top) / rect.height - 0.5
  event.currentTarget.style.setProperty('--tilt-x', `${(-y * 7).toFixed(2)}deg`)
  event.currentTarget.style.setProperty('--tilt-y', `${(x * 9).toFixed(2)}deg`)
}

function resetTilt(event) {
  event.currentTarget.style.removeProperty('--tilt-x')
  event.currentTarget.style.removeProperty('--tilt-y')
}

function HomePage() {
  return (
    <PublicLayout>
      {/* HERO */}
      <section className="hero-section hero-section--media">
        <MediaBackdrop video="/media/hero.mp4" poster="/media/hero-poster.jpg" />

        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="hero-badge">
              <span className="hero-badge__dot" aria-hidden="true" />
              Nigeria&rsquo;s opportunity network
            </p>
            <h1>
              Make room for <span>your next opportunity.</span>
            </h1>
            <p className="hero-lead">
              Uplinka brings Nigerian businesses and individuals together to explore product promotion, work and business opportunities.
            </p>
            <div className="hero-actions">
              <Button to="/signup">Get started <ArrowRight size={18} /></Button>
              <Button to="/login" variant="secondary">Log in</Button>
            </div>
            <ul className="hero-checks">
              <li><CheckCircle2 size={16} /> Free to explore</li>
              <li><CheckCircle2 size={16} /> One profile</li>
              <li><CheckCircle2 size={16} /> Clear terms</li>
            </ul>
          </div>

          <div className="hero-visual" onPointerMove={handleTilt} onPointerLeave={resetTilt}>
            <div className="hero-chip hero-chip--top">
              <Sparkles size={16} /> Terms shown upfront
            </div>

            <div className="hero-panel" aria-label="Opportunity overview">
              <div className="hero-panel__top">
                <span>Opportunity examples</span>
                <span className="example-label">Examples only</span>
              </div>
              <p className="opportunity-note">Illustrative examples only. Not live campaigns or available vacancies.</p>

              <div className="opportunity-card opportunity-card--featured">
                <span className="opportunity-card__tag">Example</span>
                <h3>Product promotion opportunity</h3>
                <p>Example listing. Terms would be shown by the business.</p>
              </div>
              <div className="opportunity-card">
                <div>
                  <h3>Community coordinator</h3>
                  <p>Example job listing</p>
                </div>
                <span className="example-label">Example</span>
              </div>
              <div className="opportunity-card">
                <div>
                  <h3>Customer support task</h3>
                  <p>Example task listing</p>
                </div>
                <span className="example-label">Example</span>
              </div>
            </div>

            <div className="hero-chip hero-chip--bottom">
              <UsersRound size={16} /> Businesses and individuals
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORY MARQUEE */}
      <section className="marquee-section" aria-label="Example categories">
        <div className="marquee">
          <div className="marquee__track">
            {[...categories, ...categories].map((category, index) => (
              <span
                className="marquee__item"
                key={`${category}-${index}`}
                aria-hidden={index >= categories.length ? 'true' : undefined}
              >
                {category}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="stats-section">
        <div className="container stats-grid">
          {stats.map((item, index) => (
            <Reveal className="stat" key={item.label} delay={index * 80}>
              <strong>{item.value}</strong>
              <span>{item.label}</span>
            </Reveal>
          ))}
        </div>
      </section>

      {/* OPPORTUNITY TYPES */}
      <section className="opportunities-section" id="opportunities">
        <div className="container">
          <div className="section-heading">
            <p className="section-eyebrow">Four ways to take part</p>
            <h2>One ecosystem. More ways forward.</h2>
            <p className="section-lead">
              Promotion, referrals, tasks and jobs live in one place, so you do not have to chase them across scattered platforms.
            </p>
          </div>

          <div className="type-grid">
            {opportunityTypes.map(({ icon: Icon, title, text }, index) => (
              <Reveal as="article" className="type-card" key={title} delay={index * 90}>
                <span className="type-card__icon"><Icon size={24} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* PEOPLE MOSAIC */}
      <section className="moments-section">
        <div className="container">
          <div className="section-heading">
            <p className="section-eyebrow">Built around everyday hustle</p>
            <h2>Promote. Work. Grow.</h2>
            <p className="section-lead">
              Whether you sell, hire or are looking for your next step, Uplinka keeps everything in one place.
            </p>
          </div>

          <div className="moments-grid">
            {moments.map(({ icon: Icon, title, text, src }, index) => (
              <Reveal as="article" className="moment" key={title} delay={index * 100}>
                <MediaImage src={src} alt="" icon={Icon} label={title} />
                <div className="moment__caption">
                  <span className="moment__icon"><Icon size={18} /></span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* VIDEO BAND */}
      <section className="video-band">
        <MediaBackdrop video="/media/band.mp4" poster="/media/band-poster.jpg" lazy tone="deep" />
        <div className="container video-band__inner">
          <p className="section-eyebrow">One profile</p>
          <h2>Four ways forward, one place to start.</h2>
          <p>
            Create an account, add your skills or your business, and explore promotion, referrals, tasks and jobs without starting over each time.
          </p>
          <div className="video-band__actions">
            <Button to="/signup">Get started <ArrowRight size={18} /></Button>
            <Button to="/marketplace" variant="secondary">Browse the marketplace</Button>
          </div>
        </div>
      </section>

      {/* AUDIENCES */}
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
              <li><CheckCircle2 size={18} /> Explore product-promotion opportunities and terms</li>
              <li><CheckCircle2 size={18} /> Apply for jobs and paid tasks</li>
              <li><CheckCircle2 size={18} /> Grow skills and professional access</li>
            </ul>
            <Button to="/signup/individual">Create an individual account <ArrowRight size={18} /></Button>
          </article>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="journey-section" id="how-it-works">
        <div className="container">
          <div className="section-heading section-heading--center">
            <p className="section-eyebrow">Simple from the start</p>
            <h2>Choose your path and start connecting.</h2>
          </div>

          <ol className="journey-grid">
            {steps.map(({ icon: Icon, title, text }, index) => (
              <Reveal as="li" className="journey-card" key={title} delay={index * 120}>
                <span className="journey-card__step">Step {index + 1}</span>
                <span className="journey-card__icon"><Icon size={22} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* PRINCIPLES */}
      <section className="trust-section">
        <div className="container">
          <div className="trust-head">
            <div>
              <p className="section-eyebrow">Designed for trust</p>
              <h2>Clear expectations. Real connections.</h2>
            </div>
            <p>
              Uplinka is being built around simple profiles, focused opportunity details and transparent account types. Listings shown here are examples, not current campaigns or vacancies.
            </p>
          </div>

          <div className="principle-grid">
            {principles.map(({ icon: Icon, title, text }, index) => (
              <Reveal className="principle" key={title} delay={index * 70}>
                <span className="principle__icon"><Icon size={20} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="faq-section">
        <div className="container faq-grid">
          <div>
            <p className="section-eyebrow">Questions</p>
            <h2>Good to know before you join.</h2>
            <p className="section-lead">
              Still unsure which account fits? Read how it works, or start with the one that sounds closest.
            </p>
            <Button to="/how-it-works" variant="secondary">See how it works <ArrowRight size={18} /></Button>
          </div>

          <div className="faq-list">
            {faqs.map(({ q, a }) => (
              <details className="faq-item" key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="cta-section">
        <div className="container cta-card">
          <div>
            <p className="section-eyebrow">Your next step starts here</p>
            <h2>Ready to find or create opportunity?</h2>
          </div>
          <div className="cta-actions">
            <Button to="/signup">Join Uplinka <ArrowRight size={18} /></Button>
            <Button to="/login" variant="secondary">Log in</Button>
          </div>
        </div>
      </section>
    </PublicLayout>
  )
}

export default HomePage

import { useState } from 'react'
import {
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  Handshake,
  Lightbulb,
  Megaphone,
  Network,
  ShieldCheck,
  ShoppingBag,
  Store,
  UserRound,
  UsersRound,
  BookOpen
} from 'lucide-react'

import PublicLayout from '../../layouts/PublicLayout.jsx'
import Button from '../../components/common/Button.jsx'
import Reveal, { MediaBackdrop, MediaImage } from '../../components/common/Reveal.jsx'

function PageIntro({ eyebrow, title, highlight, description, image = '/media/page-hero.jpg' }) {
  return (
    <section className="info-hero info-hero--media">
      <MediaBackdrop image={image} />

      <div className="container">
        <p className="section-eyebrow">{eyebrow}</p>

        <h1>
          {title} <span>{highlight}</span>
        </h1>

        <p className="info-hero__description">
          {description}
        </p>
      </div>
    </section>
  )
}

function InfoCard({ icon: Icon, title, description }) {
  return (
    <article className="info-card">
      <span className="info-card__icon">
        <Icon size={23} />
      </span>

      <h3>{title}</h3>
      <p>{description}</p>
    </article>
  )
}

function PageCTA({
  eyebrow = 'Get started',
  title,
  description,
  primaryText = 'Create an account',
  primaryTo = '/signup',
  secondaryText = 'Learn how it works',
  secondaryTo = '/how-it-works',
}) {
  return (
    <section className="info-cta-section">
      <div className="container">
        <div className="info-cta">
          <div>
            <p className="section-eyebrow">{eyebrow}</p>
            <h2>{title}</h2>
            <p>{description}</p>
          </div>

          <div className="info-cta__actions">
            <Button to={primaryTo}>
              {primaryText} <ArrowRight size={17} />
            </Button>

            <Button to={secondaryTo} variant="secondary">
              {secondaryText}
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}

/* =========================
   ABOUT PAGE
========================= */

const roadmap = [
  { icon: UsersRound, stage: 'Part 1', title: 'Accounts and profiles', text: 'Individual and Business accounts with simple profiles that carry across the platform.' },
  { icon: ShoppingBag, stage: 'Part 2', title: 'Products and storefronts', text: 'Businesses list products and services, and customers can browse and buy.' },
  { icon: Megaphone, stage: 'Part 3', title: 'Promotion and referrals', text: 'Campaigns with clear terms, so promoters know what they are agreeing to.' },
  { icon: BriefcaseBusiness, stage: 'Part 4', title: 'Tasks and jobs', text: 'Paid tasks and vacancies with stated requirements and payment terms.' },
]

export function AboutPage() {
  return (
    <PublicLayout>
      <PageIntro
        image="/media/about-hero.jpg"
        eyebrow="About Uplinka"
        title="Making opportunities"
        highlight="more accessible."
        description="Uplinka is being developed as a platform connecting businesses, organisations and individuals through product promotion, referrals, paid tasks and employment opportunities."
      />

      <section className="info-section">
        <div className="container">
          <div className="info-section__heading">
            <p className="section-eyebrow">Our platform</p>
            <h2>What is Uplinka?</h2>
          </div>

          <div className="info-story-grid">
            <div>
              <p>
                Uplinka is an opportunity ecosystem designed to make it easier
                for people and businesses to find each other, work together
                and create value.
              </p>

              <p>
                Businesses can showcase products and services, connect with
                promoters, publish paid tasks and recruit people. Individuals
                can discover opportunities and use one account to participate
                in the platform.
              </p>

              <p>
                Our goal is to bring different kinds of opportunities into
                one organised environment.
              </p>
            </div>

            <div className="info-highlight-card">
              <Network size={32} />

              <h3>One connected ecosystem.</h3>

              <p>
                Businesses create opportunities. Individuals discover and
                participate in them. Both sides benefit from meaningful
                connections.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="info-section info-section--soft">
        <div className="container">
          <div className="info-section__heading">
            <p className="section-eyebrow">Why we are building it</p>
            <h2>Problems we want to address.</h2>
            <p>
              Finding customers, work and business opportunities can be
              difficult when everything is scattered across different
              platforms and networks.
            </p>
          </div>

          <div className="info-card-grid">
            <InfoCard
              icon={ShoppingBag}
              title="Business visibility"
              description="Businesses need practical ways to showcase their products and reach potential customers."
            />

            <InfoCard
              icon={UsersRound}
              title="Access to opportunities"
              description="Individuals need better ways to discover work, promotional campaigns and paid tasks."
            />

            <InfoCard
              icon={Handshake}
              title="Business connections"
              description="Businesses and individuals need clearer ways to collaborate and agree on expectations."
            />
          </div>
        </div>
      </section>

      <section className="info-section">
        <div className="container">
          <div className="info-section__heading">
            <p className="section-eyebrow">How the ecosystem works</p>
            <h2>Three important parts. One platform.</h2>
          </div>

          <div className="info-card-grid">
            <InfoCard
              icon={Store}
              title="Businesses"
              description="List products and services, create promotional campaigns, publish tasks and recruit people."
            />

            <InfoCard
              icon={Megaphone}
              title="Promoters"
              description="Discover products and services they can promote under clearly stated campaign terms."
            />

            <InfoCard
              icon={BriefcaseBusiness}
              title="Individuals seeking work"
              description="Discover paid tasks and job opportunities using their individual account."
            />
          </div>
        </div>
      </section>

      <section className="info-section info-section--soft">
        <div className="container info-values-grid">
          <article>
            <span className="info-card__icon">
              <Lightbulb size={24} />
            </span>

            <h2>Our mission</h2>

            <p>
              To make business, promotional and work opportunities easier
              to discover, understand and access.
            </p>
          </article>

          <article>
            <span className="info-card__icon">
              <Network size={24} />
            </span>

            <h2>Our vision</h2>

            <p>
              To build a connected ecosystem where businesses, organisations
              and individuals can collaborate and grow.
            </p>
          </article>
        </div>
      </section>

      {/* Story with photo */}
      <section className="info-section">
        <div className="container info-split info-split--photo">
          <Reveal>
            <p className="section-eyebrow">Built for Nigeria</p>
            <h2>Opportunity should not depend on who you already know.</h2>
            <p>
              Uplinka is being shaped around how Nigerian businesses, promoters and job seekers already
              work, and around making those connections easier to find and easier to trust.
            </p>

            <ul className="info-check-list">
              <li><CheckCircle2 size={18} /> Clear terms before you commit</li>
              <li><CheckCircle2 size={18} /> One profile across every opportunity</li>
              <li><CheckCircle2 size={18} /> Open to businesses and organisations of every size</li>
            </ul>
          </Reveal>

          <Reveal delay={120} className="photo-stack">
            <MediaImage
              src="/media/about-story.jpg"
              alt="People working together"
              icon={UsersRound}
              label="Connecting people"
              className="media-frame--tall"
            />
            <div className="photo-stack__badge">
              <Network size={18} /> Connect. Promote. Work. Grow.
            </div>
          </Reveal>
        </div>
      </section>

      {/* Roadmap */}
      <section className="info-section info-section--soft">
        <div className="container">
          <div className="info-section__heading">
            <p className="section-eyebrow">What we are building</p>
            <h2>Four parts of one platform.</h2>
            <p>
              Features are described as available only once they are built and tested.
            </p>
          </div>

          <ol className="roadmap">
            {roadmap.map(({ icon: Icon, stage, title, text }, index) => (
              <Reveal as="li" className="roadmap__item" key={title} delay={index * 110}>
                <span className="roadmap__dot"><Icon size={18} /></span>
                <span className="roadmap__stage">{stage}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* Founder profile */}

      <section className="info-section">
        <div className="container">
          <div className="info-section__heading">
            <p className="section-eyebrow">The person behind the idea</p>
            <h2>Meet the founder.</h2>
          </div>

          <article className="founder-card">
            <div className="founder-card__portrait">
              <UserRound size={58} />
              <span>Founder photograph</span>
            </div>

            <div className="founder-card__content">
              <p className="section-eyebrow">Founder & Product Builder</p>

              <h3>Founder name</h3>

              <p>
                Uplinka is being developed around the idea that discovering
                opportunities and connecting with the right people should
                be easier.
              </p>

              <p>
                The founder is working on building a platform that brings
                business promotion, referrals, paid tasks and employment
                opportunities together.
              </p>

              <span className="founder-card__note">
                Founder profile details will be updated.
              </span>
            </div>
          </article>
        </div>
      </section>

      <PageCTA
        title="Be part of a connected opportunity ecosystem."
        description="Explore the platform and discover the direction we are building towards."
      />
    </PublicLayout>
  )
}

/* =========================
   OPPORTUNITIES PAGE
========================= */

const opportunityTypes = [
  {
    icon: Megaphone,
    title: 'Product and service promotion',
    description:
      'Businesses can list products and services that individuals may promote under agreed campaign conditions.',
    tag: 'Promotional opportunities',
  },
  {
    icon: Handshake,
    title: 'Business referral opportunities',
    description:
      'Businesses can reward people for introducing potential customers and helping generate verified business leads.',
    tag: 'Referral opportunities',
  },
  {
    icon: ClipboardList,
    title: 'Paid tasks',
    description:
      'Businesses and organisations can publish specific tasks with clear requirements, deadlines and payment terms.',
    tag: 'Task opportunities',
  },
  {
    icon: BriefcaseBusiness,
    title: 'Jobs',
    description:
      'Individuals can discover job vacancies and apply to businesses and organisations through their individual profiles.',
    tag: 'Employment opportunities',
  },
]

export function OpportunitiesPage() {
  return (
    <PublicLayout>
      <PageIntro
        eyebrow="Explore opportunities"
        title="Discover opportunities."
        highlight="Find your next step."
        description="Explore the different kinds of promotional, referral, task and employment opportunities Uplinka is being built to support."
      />

      <section className="info-section">
        <div className="container">
          <div className="info-section__heading">
            <p className="section-eyebrow">Opportunity categories</p>
            <h2>Different ways to participate.</h2>
            <p>
              The platform is being designed to support more than one
              kind of opportunity.
            </p>
          </div>

          <div className="info-card-grid">
            {opportunityTypes.map(({ icon, title, description, tag }) => (
              <article className="info-card opportunity-type-card" key={title}>
                <span className="info-card__icon">
                  {(() => {
                    const Icon = icon
                    return <Icon size={23} />
                  })()}
                </span>

                <span className="info-pill">{tag}</span>

                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>

          <div className="info-notice">
            <ShieldCheck size={22} />

            <p>
              These categories describe the intended platform features.
              They are not live listings. Actual opportunities will be
              displayed when the relevant marketplace features are available.
            </p>
          </div>
        </div>
      </section>

      <section className="info-section info-section--soft">
        <div className="container info-split">
          <div>
            <p className="section-eyebrow">For individuals</p>
            <h2>One account for your opportunities.</h2>
            <p>
              Individuals will use one account to discover promotional
              campaigns, referral opportunities, paid tasks and jobs.
            </p>

            <ul className="info-check-list">
              <li><CheckCircle2 size={18} /> Build one individual profile</li>
              <li><CheckCircle2 size={18} /> Explore different opportunity types</li>
              <li><CheckCircle2 size={18} /> Review requirements before applying</li>
            </ul>

            <Button to="/signup/individual">
              Create an individual account <ArrowRight size={17} />
            </Button>
          </div>

          <div className="info-visual-card">
            <UsersRound size={44} />
            <h3>Discover. Participate. Grow.</h3>
            <p>
              Your individual profile will be your starting point for
              participating in the Uplinka ecosystem.
            </p>
          </div>
        </div>
      </section>

      <PageCTA
        title="Start exploring the Uplinka ecosystem."
        description="Create an account and get familiar with the platform."
        primaryText="Join Uplinka"
        secondaryText="How it works"
      />
    </PublicLayout>
  )
}

/* =========================
   HOW IT WORKS PAGE
========================= */

const individualSteps = [
  'Create an individual account.',
  'Complete your profile and interests.',
  'Explore available opportunities.',
  'Review the requirements and terms.',
  'Apply or join an opportunity.',
  'Complete the agreed work and follow the stated payment process.',
]

const businessSteps = [
  'Create a business account.',
  'Set up your business or organisation profile.',
  'List products, services or opportunities.',
  'Set campaign requirements and payment terms.',
  'Review applications, leads and orders.',
  'Manage completed work and agreed commissions.',
]

function StepList({ steps }) {
  return (
    <ol className="info-step-list">
      {steps.map((step, index) => (
        <li className="info-step" key={step}>
          <span>{String(index + 1).padStart(2, '0')}</span>
          <p>{step}</p>
        </li>
      ))}
    </ol>
  )
}

function ProcessExplorer() {
  const [mode, setMode] = useState('individual')
  const [active, setActive] = useState(0)

  const isIndividual = mode === 'individual'
  const steps = isIndividual ? individualSteps : businessSteps
  const progress = ((active + 1) / steps.length) * 100

  function choose(next) {
    setMode(next)
    setActive(0)
  }

  return (
    <div className="process-explorer">
      <div className="process-explorer__tabs" role="tablist" aria-label="Choose an account type">
        <button
          type="button"
          role="tab"
          aria-selected={isIndividual}
          className={isIndividual ? 'is-active' : ''}
          onClick={() => choose('individual')}
        >
          <UsersRound size={18} /> I am an individual
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={!isIndividual}
          className={!isIndividual ? 'is-active' : ''}
          onClick={() => choose('business')}
        >
          <Building2 size={18} /> I run a business or organisation
        </button>
      </div>

      <div className="process-explorer__body" role="tabpanel">
        <div className="process-explorer__steps" key={mode}>
          <div className="process-explorer__progress" aria-hidden="true">
            <span style={{ width: `${progress}%` }} />
          </div>

          <ol>
            {steps.map((step, index) => (
              <li
                key={step}
                style={{ '--i': index }}
                className={index === active ? 'is-active' : index < active ? 'is-done' : ''}
              >
                <button type="button" onClick={() => setActive(index)} aria-current={index === active ? 'step' : undefined}>
                  <span>{index < active ? <CheckCircle2 size={16} /> : String(index + 1).padStart(2, '0')}</span>
                  <p>{step}</p>
                </button>
              </li>
            ))}
          </ol>

          <Button to={isIndividual ? '/signup/individual' : '/signup/business'}>
            {isIndividual ? 'Create an individual account' : 'Create a business account'} <ArrowRight size={17} />
          </Button>
        </div>

        <MediaImage
          key={`${mode}-img`}
          src={isIndividual ? '/media/how-individual.jpg' : '/media/how-business.jpg'}
          alt={isIndividual ? 'Individual finding opportunities' : 'Business owner at work'}
          icon={isIndividual ? UsersRound : Store}
          label={isIndividual ? 'For individuals' : 'For businesses'}
          className="media-frame--tall process-explorer__image"
        />
      </div>
    </div>
  )
}

export function HowItWorksPage() {
  return (
    <PublicLayout>
      <PageIntro
        image="/media/how-hero.jpg"
        eyebrow="How Uplinka works"
        title="A clearer path to"
        highlight="opportunity."
        description="Uplinka is designed to make participation straightforward for individuals, businesses and organisations."
      />

      <section className="info-section">
        <div className="container">
          <div className="info-section__heading">
            <p className="section-eyebrow">Two sides of the ecosystem</p>
            <h2>Choose the account that fits you.</h2>
            <p>
              Individuals and businesses have different account types and
              different ways of using the platform.
            </p>
          </div>

          <ProcessExplorer />

          <div className="info-notice">
            <ShieldCheck size={22} />

            <p>
              These steps explain the intended workflow. Account dashboards,
              opportunity management, sales tracking and payment processing
              are still part of the development plan.
            </p>
          </div>
        </div>
      </section>

      <PageCTA
        title="Your next opportunity starts with a profile."
        description="Choose the account type that matches how you plan to use Uplinka."
      />
    </PublicLayout>
  )
}

/* =========================
   BUSINESSES PAGE
========================= */

export function BusinessesPage() {
  return (
    <PublicLayout>
      <PageIntro
        eyebrow="For businesses"
        title="Reach more people."
        highlight="Grow your business."
        description="Uplinka is being built to help businesses showcase products, connect with promoters, generate referrals and find people to work with."
      />

      <section className="info-section">
        <div className="container">
          <div className="info-section__heading">
            <p className="section-eyebrow">Business tools</p>
            <h2>What businesses will be able to do.</h2>
          </div>

          <div className="info-card-grid">
            <InfoCard
              icon={ShoppingBag}
              title="List and sell products"
              description="Showcase products and services and manage customer orders through the planned marketplace."
            />

            <InfoCard
              icon={Megaphone}
              title="Create campaigns"
              description="Set up promotional opportunities and define the requirements for participating promoters."
            />

            <InfoCard
              icon={Handshake}
              title="Generate referrals"
              description="Create referral opportunities and define how qualifying leads and successful sales are rewarded."
            />

            <InfoCard
              icon={BriefcaseBusiness}
              title="Find people"
              description="Publish jobs and paid tasks for individuals with relevant skills and interests."
            />
          </div>
        </div>
      </section>

      <section className="info-section info-section--soft">
        <div className="container info-split">
          <div>
            <p className="section-eyebrow">Designed for growth</p>
            <h2>Bring your business opportunities together.</h2>

            <p>
              Instead of treating product promotion, referrals and
              recruitment as completely separate activities, Uplinka
              aims to give businesses one place to organise them.
            </p>

            <ul className="info-check-list">
              <li><CheckCircle2 size={18} /> Business profile and product listings</li>
              <li><CheckCircle2 size={18} /> Promotional campaigns</li>
              <li><CheckCircle2 size={18} /> Referral and commission rules</li>
              <li><CheckCircle2 size={18} /> Jobs and paid tasks</li>
            </ul>
          </div>

          <div className="info-visual-card">
            <Store size={44} />
            <h3>Your business. More connections.</h3>
            <p>
              Connect your products, services and business opportunities
              with people who may help you reach your goals.
            </p>
          </div>
        </div>
      </section>

      <section className="info-section">
        <div className="container info-highlight-card info-highlight-card--wide">
          <p className="section-eyebrow">Selling on Uplinka</p>
          <h2>A marketplace experience is part of the plan.</h2>
          <p>
            Businesses are intended to sell directly through Uplinka.
            This will require product pages, a shopping cart, checkout,
            order management and a reliable way to track qualifying
            promoter referrals.
          </p>
          <p>
            These systems will be developed and tested before being
            presented as available services.
          </p>
        </div>
      </section>

      <PageCTA
        eyebrow="For business owners"
        title="Bring your business onto the platform."
        description="Create a business account to get started with your Uplinka profile."
        primaryText="Create a business account"
        primaryTo="/signup/business"
      />
    </PublicLayout>
  )
}

/* =========================
   ORGANISATIONS PAGE
========================= */

const organisationTypes = [
  {
    icon: GraduationCap,
    title: 'Schools and educational institutions',
    description: 'Discover opportunities to promote programmes, activities and services.',
  },
  {
    icon: UsersRound,
    title: 'NGOs and associations',
    description: 'Connect with people, share initiatives and organise relevant opportunities.',
  },
  {
    icon: Building2,
    title: 'Cooperatives and institutions',
    description: 'Showcase services and connect with people who may support your activities.',
  },
  {
    icon: BookOpen,
    title: 'Training centres',
    description: 'Promote training programmes and discover people with relevant interests.',
  },
]

export function OrganisationsPage() {
  return (
    <PublicLayout>
      <PageIntro
        eyebrow="For organisations"
        title="Connect your organisation"
        highlight="with opportunity."
        description="Uplinka is designed to support schools, NGOs, associations, training centres and other organisations that want to connect with people and promote their activities."
      />

      <section className="info-section">
        <div className="container">
          <div className="info-section__heading">
            <p className="section-eyebrow">Who we serve</p>
            <h2>Built with different organisations in mind.</h2>
          </div>

          <div className="info-card-grid">
            {organisationTypes.map(({ icon: Icon, title, description }) => (
              <InfoCard
                key={title}
                icon={Icon}
                title={title}
                description={description}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="info-section info-section--soft">
        <div className="container">
          <div className="info-section__heading">
            <p className="section-eyebrow">What organisations can do</p>
            <h2>One business account. Different uses.</h2>
          </div>

          <div className="info-card-grid">
            <InfoCard
              icon={Megaphone}
              title="Promote activities"
              description="Share programmes, services and initiatives with people who may be interested."
            />

            <InfoCard
              icon={BriefcaseBusiness}
              title="Publish opportunities"
              description="Create relevant tasks and job listings for individuals to discover."
            />

            <InfoCard
              icon={Handshake}
              title="Build connections"
              description="Connect with promoters, applicants and other people who can support your work."
            />
          </div>
        </div>
      </section>

      <section className="info-section">
        <div className="container info-highlight-card info-highlight-card--wide">
          <p className="section-eyebrow">Account information</p>
          <h2>Organisations use a Business account.</h2>
          <p>
            Uplinka will have two main account types: Individual and Business.
            Schools, NGOs, associations and other organisations will register
            through the Business account option.
          </p>
          <p>
            This keeps registration simple while allowing different kinds
            of organisations to describe their activities in their profiles.
          </p>
        </div>
      </section>

      <PageCTA
        eyebrow="For organisations"
        title="Give your organisation a place in the ecosystem."
        description="Create a business account to begin setting up your organisation profile."
        primaryText="Register your organisation"
        primaryTo="/signup/business"
      />
    </PublicLayout>
  )
}

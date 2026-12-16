import { ArrowRight, Building2, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import AuthLayout from '../../layouts/AuthLayout.jsx'
import Button from '../../components/common/Button.jsx'

const accountTypes = [
  {
    title: 'Business account',
    description: 'For businesses, companies and organisations looking to create opportunities.',
    icon: Building2,
    to: '/signup/business',
  },
  {
    title: 'Individual account',
    description: 'One account for product promotion and paid opportunities, job searches and applications.',
    icon: UserRound,
    to: '/signup/individual',
  },
]

function SignupChoicePage() {
  return (
    <AuthLayout eyebrow="Join Uplinka" title="Choose your account type" description="Create a business profile or one individual profile for product promotion, paid opportunities and job applications.">
      <div className="account-choice-grid">
        {accountTypes.map(({ title, description, icon: Icon, to }) => (
          <article className="account-choice" key={title}>
            <span className="account-choice__icon"><Icon size={26} /></span>
            <h2>{title}</h2>
            <p>{description}</p>
            <Button to={to} variant="secondary" className="button--full">Continue <ArrowRight size={17} /></Button>
          </article>
        ))}
      </div>
      <p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p>
    </AuthLayout>
  )
}

export default SignupChoicePage

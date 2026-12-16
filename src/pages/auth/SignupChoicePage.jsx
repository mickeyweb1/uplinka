import { ArrowRight, Building2, UserRound } from 'lucide-react'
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
    description: 'For promoters and job seekers looking to promote products or find work.',
    icon: UserRound,
    to: '/signup/individual',
  },
]

function SignupChoicePage() {
  return (
    <AuthLayout eyebrow="Join Bridge" title="Choose your account type" description="Select the account that best describes how you want to use Bridge.">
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
      <p className="auth-switch">Already have an account? <a href="/login">Log in</a></p>
    </AuthLayout>
  )
}

export default SignupChoicePage

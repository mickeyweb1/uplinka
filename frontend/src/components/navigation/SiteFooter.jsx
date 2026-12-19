import { Link } from 'react-router-dom'
import Brand from '../common/Brand.jsx'

const explore = [
  { label: 'About', to: '/about' },
  { label: 'Opportunities', to: '/opportunities' },
  { label: 'How it works', to: '/how-it-works' },
]

const audiences = [
  { label: 'For Businesses', to: '/businesses' },
  { label: 'For Organisations', to: '/organisations' },
]

const account = [
  { label: 'Individual sign up', to: '/signup/individual' },
  { label: 'Business sign up', to: '/signup/business' },
  { label: 'Log in', to: '/login' },
]

function FooterColumn({ title, links }) {
  return (
    <nav className="footer-col" aria-label={title}>
      <h4>{title}</h4>
      {links.map((link) => (
        <Link key={link.to} to={link.to}>{link.label}</Link>
      ))}
    </nav>
  )
}

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div className="site-footer__top">
          <div className="site-footer__brand">
            <Brand />
            <p>Uplinka connects Nigerian businesses and individuals through promotion, referrals, paid tasks and jobs.</p>
            <strong className="footer-tagline">Connect. Promote. Work. Grow.</strong>
          </div>

          <div className="footer-cols">
            <FooterColumn title="Explore" links={explore} />
            <FooterColumn title="Who it is for" links={audiences} />
            <FooterColumn title="Account" links={account} />
          </div>
        </div>

        <div className="site-footer__bottom">
          <span>&copy; {new Date().getFullYear()} Uplinka. All rights reserved.</span>
          <span>Built in Nigeria, for Nigeria.</span>
        </div>
      </div>
    </footer>
  )
}

export default SiteFooter

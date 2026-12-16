import Brand from '../common/Brand.jsx'

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <Brand />
        <p>Building meaningful connections across Nigeria.</p>
        <span>© {new Date().getFullYear()} Bridge</span>
      </div>
    </footer>
  )
}

export default SiteFooter

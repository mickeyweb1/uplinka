import Brand from '../common/Brand.jsx'

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <Brand />
        <p>Connect. Promote. Work. Grow.</p>
        <span>© {new Date().getFullYear()} Uplinka</span>
      </div>
    </footer>
  )
}

export default SiteFooter

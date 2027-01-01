import SiteFooter from '../components/navigation/SiteFooter.jsx'
import { CatCompanion } from '../components/common/Reveal.jsx'
import SiteHeader from '../components/navigation/SiteHeader.jsx'

function PublicLayout({ children }) {
  return (
    <div className="app-shell">
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
      <CatCompanion />
    </div>
  )
}

export default PublicLayout

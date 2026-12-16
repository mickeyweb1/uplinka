import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import Brand from '../common/Brand.jsx'
import Button from '../common/Button.jsx'

function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Brand />
        <button
          className="menu-button"
          type="button"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="site-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
        <nav id="site-navigation" className={`site-nav${menuOpen ? ' site-nav--open' : ''}`} aria-label="Main navigation">
          <Link to="/#opportunities" onClick={() => setMenuOpen(false)}>Opportunities</Link>
          <Link to="/#how-it-works" onClick={() => setMenuOpen(false)}>How it works</Link>
          <Button to="/login" variant="ghost">Log in</Button>
          <Button to="/signup">Join Uplinka</Button>
        </nav>
      </div>
    </header>
  )
}

export default SiteHeader

import { useState } from 'react'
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
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
        <nav className={`site-nav${menuOpen ? ' site-nav--open' : ''}`} aria-label="Main navigation">
          <a href="/#opportunities" onClick={() => setMenuOpen(false)}>Opportunities</a>
          <a href="/#how-it-works" onClick={() => setMenuOpen(false)}>How it works</a>
          <Button to="/login" variant="ghost">Log in</Button>
          <Button to="/signup">Join Bridge</Button>
        </nav>
      </div>
    </header>
  )
}

export default SiteHeader

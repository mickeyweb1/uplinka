import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, X, ShoppingBag } from 'lucide-react'

import Brand from '../common/Brand.jsx'
import Button from '../common/Button.jsx'

const navigationLinks = [
  { label: "Marketplace", to: "/marketplace" },
  { label: "About", to: "/about" },
  { label: "Opportunities", to: "/opportunities" },
  { label: "How it works", to: "/how-it-works" },
  { label: "For Businesses", to: "/businesses" },
  { label: "For Organisations", to: "/organisations" },
];

function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Brand />

        <nav
          id="site-navigation"
          className={`site-nav${menuOpen ? ' site-nav--open' : ''}`}
          aria-label="Main navigation"
        >
          {navigationLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={closeMenu}
            >
              {link.label}
            </Link>
          ))}

          <Button
            to="/login"
            variant="ghost"
            onClick={closeMenu}
          >
            Log in
          </Button>
        </nav>

        <div className="site-header__actions">
          <Link
  to="/marketplace"
  className="site-header__marketplace"
  aria-label="Marketplace"
  title="Marketplace"
  onClick={closeMenu}
>
  <ShoppingBag size={17} />
  <span>Marketplace</span>
</Link>
          
          <Button
            to="/signup"
            onClick={closeMenu}
          >
  <span>Join Uplinka</span>
</Button>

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
        </div>
      </div>
    </header>
  )
}

export default SiteHeader

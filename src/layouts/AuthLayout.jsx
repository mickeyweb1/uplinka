import Brand from '../components/common/Brand.jsx'

function AuthLayout({ children, eyebrow, title, description }) {
  return (
    <main className="auth-layout">
      <section className="auth-layout__brand" aria-label="Bridge introduction">
        <Brand light />
        <div className="auth-layout__brand-copy">
          <p className="auth-eyebrow">Nigeria's business ecosystem</p>
          <h2>Turn ambition into access.</h2>
          <p>Build a business, promote great products or find work that moves you forward.</p>
        </div>
      </section>
      <section className="auth-layout__content">
        <div className="auth-card">
          {eyebrow && <p className="auth-eyebrow auth-eyebrow--blue">{eyebrow}</p>}
          {title && <h1>{title}</h1>}
          {description && <p className="auth-description">{description}</p>}
          {children}
        </div>
      </section>
    </main>
  )
}

export default AuthLayout

import { ArrowRight, Home } from 'lucide-react'

import PublicLayout from '../../layouts/PublicLayout.jsx'
import Button from '../../components/common/Button.jsx'

function NotFoundPage() {
  return (
    <PublicLayout>
      <section className="not-found-section">
        <div className="container not-found-content">

          <span className="not-found-code">
            404
          </span>

          <p className="section-eyebrow">
            Page not found
          </p>

          <h1>
            Looks like you've lost your connection.
          </h1>

          <p>
            The page you're looking for doesn't exist,
            may have been moved, or is temporarily unavailable.
          </p>

          <div className="not-found-actions">

            <Button to="/">
              <Home size={18} />
              Back to home
            </Button>

            <Button to="/signup" variant="secondary">
              Get started
              <ArrowRight size={18} />
            </Button>

          </div>

        </div>
      </section>
    </PublicLayout>
  )
}

export default NotFoundPage
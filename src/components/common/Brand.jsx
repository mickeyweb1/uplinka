import { Link } from 'react-router-dom'
import { Network } from 'lucide-react'

function Brand({ light = false }) {
  return (
    <Link
      className={`brand${light ? ' brand--light' : ''}`}
      to="/"
      aria-label="Bridge home"
    >
      <span className="brand__icon" aria-hidden="true">
        <Network size={20} strokeWidth={2.5} />
      </span>
      <span>Bridge</span>
    </Link>
  )
}

export default Brand

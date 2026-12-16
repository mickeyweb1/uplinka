import { Link } from 'react-router-dom'

function Button({ children, className = '', to, variant = 'primary', ...props }) {
  const classes = `button button--${variant} ${className}`.trim()

  if (to) {
    return <Link className={classes} to={to} {...props}>{children}</Link>
  }

  return <button className={classes} {...props}>{children}</button>
}

export default Button

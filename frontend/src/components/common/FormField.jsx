import { useId } from 'react'

function FormField({ label, type = 'text', hideLabel = false, ...props }) {
  const id = useId()

  return (
    <div className="form-field">
      <label htmlFor={id} className={hideLabel ? 'visually-hidden' : undefined}>{label}</label>
      <input id={id} type={type} {...props} />
    </div>
  )
}

export default FormField

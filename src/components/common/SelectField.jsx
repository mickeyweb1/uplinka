import { useId } from 'react'

function SelectField({ label, options = [], placeholder = 'Select an option', ...props }) {
  const id = useId()

  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      <select id={id} {...props}>
        <option value="" disabled>{placeholder}</option>
        {options.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    </div>
  )
}

export default SelectField

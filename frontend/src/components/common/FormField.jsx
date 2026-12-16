
import { useId, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

function FormField({
  label,
  type = 'text',
  hideLabel = false,
  id: providedId,
  ...props
}) {
  const generatedId = useId()
  const id = providedId || generatedId

  const [passwordVisible, setPasswordVisible] = useState(false)

  const isPassword = type === 'password'

  const inputType =
    isPassword && passwordVisible ? 'text' : type

  const controlClassName = isPassword
    ? 'form-field__control form-field__control--password'
    : 'form-field__control'

  return (
    <div className="form-field">
      <label
        htmlFor={id}
        className={hideLabel ? 'visually-hidden' : undefined}
      >
        {label}
      </label>

      <div className={controlClassName}>
        <input
          id={id}
          type={inputType}
          {...props}
        />

        {isPassword && (
          <button
            type="button"
            className="form-field__toggle"
            aria-label={
              passwordVisible ? 'Hide password' : 'Show password'
            }
            aria-pressed={passwordVisible}
            aria-controls={id}
            onClick={() =>
              setPasswordVisible(visible => !visible)
            }
          >
            {passwordVisible ? (
              <EyeOff size={19} />
            ) : (
              <Eye size={19} />
            )}
          </button>
        )}
      </div>
    </div>
  )
}

export default FormField

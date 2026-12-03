import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../utils/cn'

export interface ChoiceControlProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: ReactNode
  description?: string
  error?: boolean
}

function renderChoiceControl(
  type: 'checkbox' | 'radio',
  {
    label,
    description,
    error = false,
    className,
    id,
    disabled,
    ...props
  }: ChoiceControlProps,
  ref: React.ForwardedRef<HTMLInputElement>,
) {
  return (
    <label
      htmlFor={id}
      className={cn(
        'inline-flex items-start gap-2.5 text-sm text-ink select-none',
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
        className,
      )}
    >
      <input
        ref={ref}
        id={id}
        type={type}
        disabled={disabled}
        aria-invalid={error || undefined}
        className={cn(
          'mt-0.5 h-4 w-4 shrink-0 border border-line bg-cream text-primary accent-primary focus-visible:outline-none focus-visible:shadow-focus',
          type === 'checkbox' ? 'rounded' : 'rounded-full',
          error && 'border-danger',
        )}
        {...props}
      />
      {(label || description) && (
        <span className="flex flex-col">
          {label && <span className="font-medium leading-snug">{label}</span>}
          {description && (
            <span className="text-xs text-ink-muted">{description}</span>
          )}
        </span>
      )}
    </label>
  )
}

/**
 * Casilla de verificación con etiqueta y descripción opcional.
 */
export const Checkbox = forwardRef<HTMLInputElement, ChoiceControlProps>(
  function Checkbox(props, ref) {
    return renderChoiceControl('checkbox', props, ref)
  },
)

/**
 * Botón de opción única con etiqueta y descripción opcional.
 */
export const Radio = forwardRef<HTMLInputElement, ChoiceControlProps>(
  function Radio(props, ref) {
    return renderChoiceControl('radio', props, ref)
  },
)

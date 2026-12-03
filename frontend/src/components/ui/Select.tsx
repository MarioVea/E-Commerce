import { forwardRef, type SelectHTMLAttributes } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '../../utils/cn'
import {
  controlBaseClasses,
  controlErrorClasses,
  controlSizeClasses,
  type FieldSize,
} from './fieldStyles'

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  error?: boolean
  uiSize?: FieldSize
}

/**
 * Selector desplegable estilizado con indicador visual uniforme.
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { error = false, uiSize = 'md', className, children, ...props },
  ref,
) {
  return (
    <div className="relative">
      <select
        ref={ref}
        aria-invalid={error || undefined}
        className={cn(
          controlBaseClasses,
          controlSizeClasses[uiSize],
          'appearance-none pr-10',
          error && controlErrorClasses,
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
        aria-hidden="true"
      />
    </div>
  )
})

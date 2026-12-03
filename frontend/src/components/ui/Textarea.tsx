import { forwardRef, type TextareaHTMLAttributes } from 'react'
import { cn } from '../../utils/cn'
import { controlBaseClasses, controlErrorClasses } from './fieldStyles'

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean
}

/**
 * Área de texto multilínea alineada con los tokens cálidos del sistema.
 */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea({ error = false, rows = 4, className, ...props }, ref) {
    return (
      <textarea
        ref={ref}
        rows={rows}
        aria-invalid={error || undefined}
        className={cn(
          controlBaseClasses,
          'px-3.5 py-2.5 text-sm leading-relaxed',
          error && controlErrorClasses,
          className,
        )}
        {...props}
      />
    )
  },
)

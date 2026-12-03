import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../utils/cn'
import {
  controlBaseClasses,
  controlErrorClasses,
  controlSizeClasses,
  type FieldSize,
} from './fieldStyles'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: boolean
  uiSize?: FieldSize
  leftSlot?: ReactNode
  rightSlot?: ReactNode
}

/**
 * Campo de texto con soporte de iconos/ranuras laterales y estado de error.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    error = false,
    uiSize = 'md',
    leftSlot,
    rightSlot,
    className,
    ...props
  },
  ref,
) {
  const inputElement = (
    <input
      ref={ref}
      aria-invalid={error || undefined}
      className={cn(
        controlBaseClasses,
        controlSizeClasses[uiSize],
        leftSlot && 'pl-10',
        rightSlot && 'pr-10',
        error && controlErrorClasses,
        className,
      )}
      {...props}
    />
  )

  if (!leftSlot && !rightSlot) {
    return inputElement
  }

  return (
    <div className="relative flex items-center">
      {leftSlot && (
        <span className="pointer-events-none absolute left-3 flex items-center text-ink-muted">
          {leftSlot}
        </span>
      )}
      {inputElement}
      {rightSlot && (
        <span className="absolute right-3 flex items-center text-ink-muted">
          {rightSlot}
        </span>
      )}
    </div>
  )
})

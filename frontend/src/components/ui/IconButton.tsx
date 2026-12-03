import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '../../utils/cn'
import {
  buttonBaseClasses,
  buttonVariantClasses,
  type ButtonSize,
  type ButtonVariant,
} from './buttonStyles'

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  label: string
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
}

const iconSizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 w-9',
  md: 'h-10 w-10',
  lg: 'h-11 w-11',
}

/**
 * Botón cuadrado pensado para acciones con solo icono y etiqueta accesible obligatoria.
 */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton(
    {
      label,
      variant = 'ghost',
      size = 'md',
      loading = false,
      disabled,
      type = 'button',
      title,
      className,
      children,
      ...props
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        aria-label={label}
        title={title ?? label}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        className={cn(
          buttonBaseClasses,
          buttonVariantClasses[variant],
          iconSizeClasses[size],
          'shrink-0',
          className,
        )}
        {...props}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          children
        )}
      </button>
    )
  },
)

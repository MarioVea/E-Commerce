import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '../../utils/cn'

export type BadgeVariant =
  | 'neutral'
  | 'primary'
  | 'olive'
  | 'success'
  | 'warning'
  | 'danger'

export type BadgeSize = 'sm' | 'md'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
  size?: BadgeSize
  children: ReactNode
}

const badgeVariantClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-sand text-ink border border-line',
  primary: 'bg-primary/15 text-primary-dark dark:text-primary border border-primary/25',
  olive: 'bg-olive/15 text-olive border border-olive/25',
  success: 'bg-success/15 text-success border border-success/25',
  warning: 'bg-warning/15 text-warning border border-warning/25',
  danger: 'bg-danger/15 text-danger border border-danger/25',
}

const badgeSizeClasses: Record<BadgeSize, string> = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-1 text-xs',
}

/**
 * Etiqueta de estado o categoría con paleta cálida y semántica.
 */
export function Badge({
  variant = 'neutral',
  size = 'md',
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-pill font-medium leading-none whitespace-nowrap',
        badgeVariantClasses[variant],
        badgeSizeClasses[size],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  )
}

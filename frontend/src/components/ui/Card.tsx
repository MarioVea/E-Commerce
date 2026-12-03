import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '../../utils/cn'

export type CardVariant = 'default' | 'sand' | 'outlined'
export type CardPadding = 'none' | 'sm' | 'md' | 'lg'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant
  padding?: CardPadding
  interactive?: boolean
  children: ReactNode
}

const variantClasses: Record<CardVariant, string> = {
  default: 'bg-cream border border-line shadow-card',
  sand: 'bg-sand/75 border border-line shadow-soft',
  outlined: 'bg-transparent border border-line',
}

const paddingClasses: Record<CardPadding, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
}

/**
 * Superficie contenedora cálida para tarjetas de producto, resumen y paneles.
 */
export function Card({
  variant = 'default',
  padding = 'md',
  interactive = false,
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-card text-ink',
        variantClasses[variant],
        paddingClasses[padding],
        interactive &&
          'transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-elevated',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardHeader({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('mb-4 flex items-start justify-between gap-3', className)}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardTitle({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn('font-display text-lg font-semibold text-ink', className)}
      {...props}
    >
      {children}
    </h3>
  )
}

export function CardContent({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('text-sm text-ink', className)} {...props}>
      {children}
    </div>
  )
}

export function CardFooter({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'mt-4 flex items-center justify-between gap-3 border-t border-line pt-4',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}

import type { HTMLAttributes } from 'react'
import { cn } from '../../utils/cn'

export type SkeletonVariant = 'rect' | 'circle' | 'text'

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  variant?: SkeletonVariant
}

const variantClasses: Record<SkeletonVariant, string> = {
  rect: 'rounded-control',
  circle: 'rounded-full',
  text: 'h-4 rounded-control',
}

/**
 * Marcador de carga animado con tonos cálidos.
 */
export function Skeleton({
  variant = 'rect',
  className,
  ...props
}: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse bg-sand/90',
        variantClasses[variant],
        className,
      )}
      {...props}
    />
  )
}

/**
 * Esqueleto prearmado para tarjetas de catálogo o resumen.
 */
export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'rounded-card border border-line bg-cream p-4 shadow-soft',
        className,
      )}
    >
      <Skeleton className="aspect-square w-full" />
      <div className="mt-4 space-y-2.5">
        <Skeleton variant="text" className="w-1/3" />
        <Skeleton variant="text" className="h-5 w-4/5" />
        <Skeleton variant="text" className="w-1/2" />
      </div>
    </div>
  )
}

import { Star } from 'lucide-react'
import { cn } from '../../utils/cn'

export type RatingSize = 'sm' | 'md'

export interface RatingProps {
  value: number
  count?: number
  showValue?: boolean
  size?: RatingSize
  className?: string
}

const starSizes: Record<RatingSize, string> = {
  sm: 'h-3.5 w-3.5',
  md: 'h-4 w-4',
}

/**
 * Muestra la calificación promedio en estrellas y el total de reseñas.
 */
export function Rating({
  value,
  count,
  showValue = true,
  size = 'sm',
  className,
}: RatingProps) {
  const clamped = Math.max(0, Math.min(5, value))
  const rounded = Math.round(clamped)

  return (
    <div
      className={cn('inline-flex items-center gap-1.5', className)}
      aria-label={`Calificación ${clamped.toFixed(1)} de 5`}
    >
      <div className="flex items-center gap-0.5" aria-hidden="true">
        {Array.from({ length: 5 }, (_, index) => {
          const filled = index < rounded
          return (
            <Star
              key={index}
              className={cn(
                starSizes[size],
                filled ? 'fill-warning text-warning' : 'text-line',
              )}
            />
          )
        })}
      </div>
      {showValue && (
        <span className="text-xs font-semibold text-ink tabular-nums">
          {clamped.toFixed(1)}
        </span>
      )}
      {typeof count === 'number' && (
        <span className="text-xs text-ink-muted tabular-nums">({count})</span>
      )}
    </div>
  )
}

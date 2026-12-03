import { cn } from '../../utils/cn'

export type PriceSize = 'sm' | 'md' | 'lg'

export interface PriceProps {
  amount: number
  compareAtAmount?: number | null
  currency?: string
  size?: PriceSize
  className?: string
}

const sizeClasses: Record<PriceSize, string> = {
  sm: 'text-sm font-semibold',
  md: 'text-base font-bold',
  lg: 'text-2xl font-bold',
}

/**
 * Formatea un monto numérico como moneda en español.
 */
export function formatCurrency(amount: number, currency = 'MXN'): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

/**
 * Muestra el precio actual de un producto y, opcionalmente, el precio anterior tachado.
 */
export function Price({
  amount,
  compareAtAmount,
  currency = 'MXN',
  size = 'md',
  className,
}: PriceProps) {
  const hasDiscount =
    typeof compareAtAmount === 'number' && compareAtAmount > amount

  return (
    <span className={cn('inline-flex items-baseline gap-2', className)}>
      <span
        className={cn(
          'font-display tracking-tight text-ink tabular-nums',
          sizeClasses[size],
        )}
      >
        {formatCurrency(amount, currency)}
      </span>
      {hasDiscount && (
        <span className="text-xs text-ink-muted line-through tabular-nums">
          {formatCurrency(compareAtAmount, currency)}
        </span>
      )}
    </span>
  )
}

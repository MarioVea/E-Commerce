import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Loader2, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react'
import { api } from '../../services/api'
import type {
  Address,
  CartItem,
  CouponValidationResult,
  OrderQuote,
  ShippingMethod,
} from '../../types'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Price,
  formatCurrency,
} from '../ui'
import { CouponField } from './CouponField'

export interface CheckoutSummaryProps {
  items: CartItem[]
  itemCount: number
  fallbackSubtotal: number
  selectedAddress: Address | null
  selectedShipping: ShippingMethod | null
  appliedCoupon: CouponValidationResult | null
  onApplyCoupon: (result: CouponValidationResult) => void
  onRemoveCoupon: () => void
}

export function CheckoutSummary({
  items,
  itemCount,
  fallbackSubtotal,
  selectedAddress,
  selectedShipping,
  appliedCoupon,
  onApplyCoupon,
  onRemoveCoupon,
}: CheckoutSummaryProps) {
  const quotePayload = {
    items: items.map((item) => ({
      id_producto_color: item.id_producto_color,
      cantidad: item.cantidad,
    })),
    codigo_cupon: appliedCoupon?.cupon.codigo,
    id_direccion_envio: selectedAddress?.id_direccion,
    id_metodo_envio: selectedShipping?.id_metodo_envio,
  }

  const quoteQuery = useQuery({
    queryKey: [
      'order-quote',
      quotePayload.items,
      quotePayload.codigo_cupon ?? null,
      quotePayload.id_direccion_envio ?? null,
      quotePayload.id_metodo_envio ?? null,
    ],
    queryFn: async () => {
      const response = await api.post<OrderQuote>('/orders/quote', quotePayload)
      return response.data
    },
    enabled: items.length > 0,
    placeholderData: keepPreviousData,
  })

  const quote = quoteQuery.data
  const subtotal = quote?.subtotal ?? fallbackSubtotal
  const discount = quote?.descuento ?? appliedCoupon?.descuento ?? 0
  const shippingCost = quote?.costo_envio ?? selectedShipping?.costo ?? 0
  const taxAmount = quote?.impuesto?.monto ?? 0
  const displayTotal =
    quote?.total ??
    Math.max(0, subtotal - discount) + shippingCost + taxAmount

  return (
    <aside className="space-y-4 lg:sticky lg:top-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>Resumen del pedido</CardTitle>
            <p className="mt-0.5 text-xs text-ink-muted">
              {itemCount === 1
                ? '1 artículo en tu bolsa'
                : `${itemCount} artículos en tu bolsa`}
            </p>
          </div>

          {quoteQuery.isFetching && (
            <span
              className="inline-flex items-center gap-1.5 text-xs text-ink-muted"
              aria-live="polite"
            >
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Actualizando
            </span>
          )}
        </CardHeader>

        <CardContent className="space-y-4">
          <ul className="max-h-56 divide-y divide-line overflow-y-auto pr-1">
            {items.map((item) => (
              <li
                key={item.id_producto_color}
                className="flex items-start justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="line-clamp-1 font-medium text-ink">
                    {item.nombre_producto}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {item.color ?? 'Color'} / {item.talla ?? 'Única'} ×{' '}
                    {item.cantidad}
                  </p>
                </div>
                <span className="shrink-0 font-medium text-ink tabular-nums">
                  {formatCurrency(item.precio * item.cantidad)}
                </span>
              </li>
            ))}
          </ul>

          <div className="border-t border-line pt-4">
            <CouponField
              items={items}
              appliedCoupon={appliedCoupon}
              onApplyCoupon={onApplyCoupon}
              onRemoveCoupon={onRemoveCoupon}
            />
          </div>

          {quote?.promocion && (
            <div className="flex items-start gap-2 rounded-control border border-olive/30 bg-olive/10 px-3 py-2 text-xs text-ink">
              <Sparkles
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-olive"
                aria-hidden="true"
              />
              <span>
                Promoción automática aplicada:{' '}
                <strong className="font-semibold">
                  {quote.promocion.nombre}
                </strong>{' '}
                (-{formatCurrency(quote.promocion.descuento)})
              </span>
            </div>
          )}

          <dl className="space-y-2.5 border-t border-line pt-4 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink-muted">Subtotal</dt>
              <dd className="font-medium text-ink tabular-nums">
                {formatCurrency(subtotal)}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink-muted">
                Descuento
                {quote?.cupon ? ` (${quote.cupon.codigo})` : ''}
              </dt>
              <dd
                className={
                  discount > 0
                    ? 'font-medium text-success tabular-nums'
                    : 'font-medium text-ink-muted tabular-nums'
                }
              >
                {discount > 0
                  ? `-${formatCurrency(discount)}`
                  : formatCurrency(0)}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink-muted">
                Envío
                {selectedShipping ? ` · ${selectedShipping.nombre}` : ''}
              </dt>
              <dd className="font-medium text-ink tabular-nums">
                {selectedShipping
                  ? shippingCost <= 0
                    ? 'Gratis'
                    : formatCurrency(shippingCost)
                  : 'Por definir'}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink-muted">
                {quote?.impuesto
                  ? `${quote.impuesto.nombre} (${quote.impuesto.tasa}%)`
                  : 'Impuestos'}
              </dt>
              <dd className="font-medium text-ink tabular-nums">
                {quoteQuery.isLoading && !quote
                  ? 'Calculando...'
                  : formatCurrency(taxAmount)}
              </dd>
            </div>
          </dl>

          {quoteQuery.isError && (
            <div className="flex items-center justify-between gap-2 rounded-control border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-ink">
              <span>Mostrando cálculo estimado.</span>
              <button
                type="button"
                onClick={() => quoteQuery.refetch()}
                className="inline-flex items-center gap-1 font-semibold text-primary-dark underline underline-offset-2 hover:text-primary dark:text-primary"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                Reintentar
              </button>
            </div>
          )}

          <div className="flex items-baseline justify-between gap-4 border-t border-line pt-4">
            <span className="font-display text-base font-semibold text-ink">
              Total
            </span>
            <Price amount={displayTotal} size="lg" />
          </div>

          <p className="flex items-center gap-2 text-xs text-ink-muted">
            <ShieldCheck
              className="h-4 w-4 shrink-0 text-olive"
              aria-hidden="true"
            />
            <span>El monto final se confirma al registrar tu pedido.</span>
          </p>
        </CardContent>
      </Card>
    </aside>
  )
}

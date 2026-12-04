import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Banknote,
  Check,
  CreditCard,
  Landmark,
  ShieldCheck,
  Wallet,
} from 'lucide-react'
import { api } from '../../services/api'
import type { PaymentMethod } from '../../types'
import { cn } from '../../utils/cn'
import { EmptyState, ErrorState, Skeleton } from '../ui'

function PaymentMethodIcon({ name }: { name: string }) {
  const normalized = name.toLowerCase()

  if (normalized.includes('transfer') || normalized.includes('spei')) {
    return <Landmark className="h-5 w-5" aria-hidden="true" />
  }
  if (normalized.includes('efectivo') || normalized.includes('contra')) {
    return <Banknote className="h-5 w-5" aria-hidden="true" />
  }
  if (normalized.includes('paypal') || normalized.includes('billetera')) {
    return <Wallet className="h-5 w-5" aria-hidden="true" />
  }
  return <CreditCard className="h-5 w-5" aria-hidden="true" />
}

export interface PaymentStepProps {
  selectedMethodId: number | null
  onSelectMethod: (method: PaymentMethod) => void
  onStepErrorClear?: () => void
}

export function PaymentStep({
  selectedMethodId,
  onSelectMethod,
  onStepErrorClear,
}: PaymentStepProps) {
  const paymentQuery = useQuery({
    queryKey: ['payment-methods'],
    queryFn: async () => {
      const response = await api.get<PaymentMethod[]>('/payment-methods')
      return response.data
    },
  })

  const methods = paymentQuery.data ?? []

  useEffect(() => {
    if (methods.length === 0) return

    const alreadySelected = methods.some(
      (method) => method.id_metodo_pago === selectedMethodId,
    )
    if (alreadySelected) return

    onSelectMethod(methods[0])
  }, [methods, selectedMethodId, onSelectMethod])

  if (paymentQuery.isLoading) {
    return (
      <div className="space-y-3" aria-hidden="true">
        <Skeleton className="h-24 w-full rounded-card" />
        <Skeleton className="h-24 w-full rounded-card" />
      </div>
    )
  }

  if (paymentQuery.isError) {
    return (
      <ErrorState
        title="No pudimos cargar los métodos de pago"
        description="Revisa tu conexión y vuelve a intentarlo."
        onRetry={() => paymentQuery.refetch()}
      />
    )
  }

  if (methods.length === 0) {
    return (
      <EmptyState
        icon={<CreditCard className="h-6 w-6" aria-hidden="true" />}
        title="No hay métodos de pago disponibles"
        description="Por el momento no encontramos opciones de pago activas. Inténtalo más tarde o contáctanos en soporte."
      />
    )
  }

  return (
    <div className="space-y-4">
      <p className="text-sm font-medium text-ink">
        Selecciona cómo prefieres pagar tu pedido
      </p>

      <div
        role="radiogroup"
        aria-label="Métodos de pago disponibles"
        className="space-y-3"
      >
        {methods.map((method) => {
          const isSelected = method.id_metodo_pago === selectedMethodId

          return (
            <button
              key={method.id_metodo_pago}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => {
                onSelectMethod(method)
                onStepErrorClear?.()
              }}
              className={cn(
                'flex w-full items-start justify-between gap-4 rounded-card border p-4 text-left transition-all focus-visible:outline-none focus-visible:shadow-focus',
                isSelected
                  ? 'border-primary bg-primary/5 shadow-soft'
                  : 'border-line bg-canvas hover:border-primary/40 hover:bg-sand/30',
              )}
            >
              <div className="flex min-w-0 items-start gap-3">
                <span
                  className={cn(
                    'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                    isSelected
                      ? 'border-primary bg-primary text-cream'
                      : 'border-line bg-cream',
                  )}
                >
                  {isSelected && (
                    <Check className="h-3 w-3" aria-hidden="true" />
                  )}
                </span>

                <div className="min-w-0">
                  <p className="font-display text-sm font-semibold text-ink sm:text-base">
                    {method.nombre}
                  </p>
                  {method.descripcion && (
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted sm:text-sm">
                      {method.descripcion}
                    </p>
                  )}
                </div>
              </div>

              <span
                className={cn(
                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-control',
                  isSelected
                    ? 'bg-primary/15 text-primary'
                    : 'bg-sand text-ink-muted',
                )}
              >
                <PaymentMethodIcon name={method.nombre} />
              </span>
            </button>
          )
        })}
      </div>

      <div className="flex items-start gap-2.5 rounded-control border border-line bg-sand/30 px-4 py-3 text-xs text-ink-muted">
        <ShieldCheck
          className="mt-0.5 h-4 w-4 shrink-0 text-olive"
          aria-hidden="true"
        />
        <span>
          Tu información está protegida. El cargo y la confirmación se realizan
          al completar el último paso de revisión.
        </span>
      </div>
    </div>
  )
}

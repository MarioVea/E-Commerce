import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Check, Clock, Truck } from 'lucide-react'
import { api } from '../../services/api'
import type { ShippingMethod } from '../../types'
import { cn } from '../../utils/cn'
import { Badge, EmptyState, ErrorState, Skeleton, formatCurrency } from '../ui'

export function formatEstimatedDays(days: number | null): string {
  if (!days || days <= 0) {
    return 'Tiempo de entrega por confirmar'
  }
  if (days === 1) {
    return 'Entrega estimada en 1 día hábil'
  }
  return `Entrega estimada en ${days} días hábiles`
}

export interface ShippingStepProps {
  selectedMethodId: number | null
  onSelectMethod: (method: ShippingMethod) => void
  onStepErrorClear?: () => void
}

export function ShippingStep({
  selectedMethodId,
  onSelectMethod,
  onStepErrorClear,
}: ShippingStepProps) {
  const shippingQuery = useQuery({
    queryKey: ['shipping-methods'],
    queryFn: async () => {
      const response = await api.get<ShippingMethod[]>('/shipping-methods')
      return response.data
    },
  })

  const methods = shippingQuery.data ?? []

  useEffect(() => {
    if (methods.length === 0) return

    const alreadySelected = methods.some(
      (method) => method.id_metodo_envio === selectedMethodId,
    )
    if (alreadySelected) return

    onSelectMethod(methods[0])
  }, [methods, selectedMethodId, onSelectMethod])

  if (shippingQuery.isLoading) {
    return (
      <div className="space-y-3" aria-hidden="true">
        <Skeleton className="h-24 w-full rounded-card" />
        <Skeleton className="h-24 w-full rounded-card" />
      </div>
    )
  }

  if (shippingQuery.isError) {
    return (
      <ErrorState
        title="No pudimos cargar los métodos de envío"
        description="Revisa tu conexión y vuelve a intentarlo."
        onRetry={() => shippingQuery.refetch()}
      />
    )
  }

  if (methods.length === 0) {
    return (
      <EmptyState
        icon={<Truck className="h-6 w-6" aria-hidden="true" />}
        title="No hay métodos de envío disponibles"
        description="Por el momento no encontramos opciones de entrega activas. Inténtalo más tarde o contáctanos en soporte."
      />
    )
  }

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-ink">
        Elige cómo quieres recibir tu pedido
      </p>

      <div
        role="radiogroup"
        aria-label="Métodos de envío disponibles"
        className="space-y-3"
      >
        {methods.map((method) => {
          const isSelected = method.id_metodo_envio === selectedMethodId
          const isFree = method.costo <= 0

          return (
            <button
              key={method.id_metodo_envio}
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
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-ink-muted">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{formatEstimatedDays(method.dias_estimados)}</span>
                  </p>
                </div>
              </div>

              <div className="shrink-0 text-right">
                {isFree ? (
                  <Badge variant="success" size="md">
                    Gratis
                  </Badge>
                ) : (
                  <span className="font-display text-base font-bold text-ink tabular-nums">
                    {formatCurrency(method.costo)}
                  </span>
                )}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

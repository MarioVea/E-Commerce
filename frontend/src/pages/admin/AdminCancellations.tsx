import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api } from '../../services/api'
import type { Order } from '../../types'
import { cn } from '../../utils/cn'
import { formatOrderDate, formatOrderNumber } from '../../utils/orders'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Skeleton,
  formatCurrency,
} from '../../components/ui'
import { buttonBaseClasses, buttonVariantClasses } from '../../components/ui/buttonStyles'
import OrderFilters, {
  EMPTY_ORDER_FILTERS,
  filterOrders,
  hasActiveOrderFilters,
  type OrderFilterState,
} from './OrderFilters'

export default function AdminCancellations() {
  const [filters, setFilters] = useState<OrderFilterState>(EMPTY_ORDER_FILTERS)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-cancellations'],
    queryFn: async () => {
      const res = await api.get<Order[]>('/admin/orders', {
        params: { estado: 'Cancelada' },
      })
      return res.data
    },
  })

  const orders = filterOrders(data ?? [], filters)

  return (
    <section className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
          Operación
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
          Cancelaciones
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-muted">
          Pedidos cancelados por clientes o por el equipo de administración.
        </p>
      </div>

      <OrderFilters
        value={filters}
        onChange={setFilters}
        showStatus={false}
      />

      <p className="text-xs text-ink-muted" aria-live="polite">
        {isLoading
          ? 'Cargando cancelaciones...'
          : `Mostrando ${orders.length} de ${data?.length ?? 0} cancelaciones`}
      </p>

      {isLoading ? (
        <div className="space-y-3" aria-hidden="true">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-40 rounded-card" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          title="No pudimos cargar las cancelaciones"
          description="Revisa tu conexión e intenta de nuevo para consultar los pedidos cancelados."
          onRetry={() => refetch()}
        />
      ) : orders.length === 0 ? (
        <EmptyState
          title={
            hasActiveOrderFilters(filters)
              ? 'Sin coincidencias'
              : 'No hay cancelaciones registradas'
          }
          description={
            hasActiveOrderFilters(filters)
              ? 'Ajusta los filtros o limpia la búsqueda para ver más registros.'
              : 'Los pedidos cancelados aparecerán aquí.'
          }
          action={
            hasActiveOrderFilters(filters) ? (
              <Button
                variant="secondary"
                onClick={() => setFilters({ ...EMPTY_ORDER_FILTERS })}
              >
                Limpiar filtros
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const date = formatOrderDate(
              order.fecha_cancelacion ?? order.fecha_creacion,
            )

            return (
              <Card key={order.id_venta} padding="sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-base font-semibold text-ink">
                      {formatOrderNumber(order)}
                    </p>
                    <p className="text-xs text-ink-muted">{date.full}</p>
                    <p className="mt-1 text-sm text-ink-muted">
                      {order.usuario
                        ? `${order.usuario.nombre} ${order.usuario.primer_apellido}`
                        : `Usuario #${order.id_usuario}`}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <Badge variant="danger" size="sm">
                      Cancelada
                    </Badge>
                    <p className="font-display text-base font-bold text-ink tabular-nums">
                      {formatCurrency(order.total_venta)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex justify-end border-t border-line pt-3">
                  <Link
                    to={`/admin/orders/${order.id_venta}`}
                    className={cn(
                      buttonBaseClasses,
                      buttonVariantClasses.secondary,
                      'h-9 px-3 text-sm',
                    )}
                  >
                    Ver pedido
                  </Link>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </section>
  )
}

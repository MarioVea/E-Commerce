import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CircleDollarSign,
  Eye,
  Package,
  ShoppingCart,
  Truck,
} from 'lucide-react'
import { api } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import type { Order } from '../../types'
import { cn } from '../../utils/cn'
import {
  formatOrderDate,
  formatOrderNumber,
  getOrderStatus,
  ORDER_STATUS_META,
} from '../../utils/orders'
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  EmptyState,
  Select,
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

function readApiError(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (
      error as {
        response?: { data?: { error?: string; message?: string } }
      }
    ).response
    const message = response?.data?.error ?? response?.data?.message
    if (message) return message
  }

  return fallback
}

export default function AdminOrders() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [filters, setFilters] = useState<OrderFilterState>(EMPTY_ORDER_FILTERS)
  const [error, setError] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: async () => {
      const res = await api.get<Order[]>('/admin/orders')
      return res.data
    },
  })

  const updateStatus = useMutation({
    mutationFn: async ({ id, estado }: { id: number; estado: string }) => {
      await api.patch(`/admin/orders/${id}/status`, { estado })
    },
    onSuccess: (_result, variables) => {
      setError('')
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] })
      queryClient.invalidateQueries({ queryKey: ['admin-returns'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
      toast.success(
        'Estado actualizado',
        `El pedido cambió a ${variables.estado}.`,
      )
    },
    onError: (mutationError: unknown) => {
      setError(
        readApiError(
          mutationError,
          'No se pudo actualizar el estado del pedido.',
        ),
      )
    },
  })

  const orders = filterOrders(data ?? [], filters)
  const allOrders = data ?? []
  const pendientes = allOrders.filter(
    (order) => order.estado_venta?.nombre_estado === 'Pendiente',
  ).length
  const enProceso = allOrders.filter((order) =>
    ['Pagada', 'Enviada'].includes(order.estado_venta?.nombre_estado ?? ''),
  ).length
  const ingresos = allOrders
    .filter(
      (order) =>
        !['Cancelada', 'Devuelta'].includes(
          order.estado_venta?.nombre_estado ?? '',
        ),
    )
    .reduce((total, order) => total + order.total_venta, 0)

  const summary = [
    {
      label: 'Pedidos',
      value: allOrders.length,
      icon: ShoppingCart,
      tone: 'text-primary bg-primary/10',
      format: (value: number) => String(value),
    },
    {
      label: 'Pendientes',
      value: pendientes,
      icon: Package,
      tone: 'text-warning bg-warning/10',
      format: (value: number) => String(value),
    },
    {
      label: 'En proceso',
      value: enProceso,
      icon: Truck,
      tone: 'text-olive bg-olive/10',
      format: (value: number) => String(value),
    },
    {
      label: 'Ingresos',
      value: ingresos,
      icon: CircleDollarSign,
      tone: 'text-success bg-success/10',
      format: (value: number) => formatCurrency(value),
    },
  ]

  return (
    <section className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Administración', to: '/admin' },
          { label: 'Pedidos' },
        ]}
      />

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
          Operación
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
          Pedidos
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-muted">
          Consulta el historial de compras, filtra por estado o fecha y da
          seguimiento a cada pedido.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {summary.map((item) => {
          const Icon = item.icon
          return (
            <Card
              key={item.label}
              padding="sm"
              className="flex items-center gap-3"
            >
              <span
                className={cn(
                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
                  item.tone,
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs text-ink-muted">{item.label}</p>
                <p className="truncate font-display text-xl font-bold text-ink">
                  {item.format(item.value)}
                </p>
              </div>
            </Card>
          )
        })}
      </div>

      <OrderFilters value={filters} onChange={setFilters} />

      {error && (
        <p
          role="alert"
          className="rounded-control border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-ink-muted" aria-live="polite">
          Mostrando {orders.length} de {allOrders.length} pedidos
        </p>
        {hasActiveOrderFilters(filters) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setFilters({ ...EMPTY_ORDER_FILTERS })}
          >
            Quitar filtros
          </Button>
        )}
      </div>

      {isLoading ? (
        <Card padding="none" className="overflow-hidden">
          <div className="space-y-3 p-4" aria-hidden="true">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-14 rounded-control" />
            ))}
          </div>
        </Card>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<ShoppingCart className="h-6 w-6" aria-hidden="true" />}
          title={
            hasActiveOrderFilters(filters)
              ? 'Sin coincidencias'
              : 'Aún no hay pedidos registrados'
          }
          description={
            hasActiveOrderFilters(filters)
              ? 'Ajusta los filtros o limpia la búsqueda para ver más pedidos.'
              : 'Los pedidos aparecerán aquí en cuanto los clientes completen su compra.'
          }
          action={
            hasActiveOrderFilters(filters) ? (
              <Button
                variant="secondary"
                onClick={() => setFilters({ ...EMPTY_ORDER_FILTERS })}
              >
                Limpiar filtros
              </Button>
            ) : (
              <Link
                to="/admin/products"
                className={cn(
                  buttonBaseClasses,
                  buttonVariantClasses.secondary,
                  'h-10 px-4 text-sm',
                )}
              >
                Ir a productos
              </Link>
            )
          }
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[64rem] text-left text-sm">
              <thead className="border-b border-line bg-sand/60 text-xs uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Pedido</th>
                  <th className="px-4 py-3 font-semibold">Cliente</th>
                  <th className="px-4 py-3 font-semibold">Artículos</th>
                  <th className="px-4 py-3 font-semibold">Estado</th>
                  <th className="px-4 py-3 text-right font-semibold">Total</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {orders.map((order) => {
                  const status = getOrderStatus(
                    order.estado_venta?.nombre_estado,
                  )
                  const date = formatOrderDate(order.fecha_creacion)
                  const articulos = (order.venta_detalle ?? []).reduce(
                    (total, detail) => total + detail.cantidad,
                    0,
                  )
                  const currentStatus =
                    order.estado_venta?.nombre_estado ?? ''

                  return (
                    <tr
                      key={order.id_venta}
                      className="transition-colors hover:bg-sand/30"
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-ink">
                          {formatOrderNumber(order)}
                        </p>
                        <p className="text-xs text-ink-muted">{date.full}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink">
                          {order.usuario
                            ? `${order.usuario.nombre} ${order.usuario.primer_apellido}`
                            : `Usuario #${order.id_usuario}`}
                        </p>
                        <p className="text-xs text-ink-muted">
                          Cliente #{order.id_usuario}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-ink">
                          {articulos}{' '}
                          {articulos === 1 ? 'artículo' : 'artículos'}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {order.venta_detalle?.length ?? 0}{' '}
                          {order.venta_detalle?.length === 1
                            ? 'producto'
                            : 'productos'}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={status.variant} size="sm">
                          {status.label}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="font-display text-base font-bold text-ink tabular-nums">
                          {formatCurrency(order.total_venta)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <Select
                            uiSize="sm"
                            value={currentStatus}
                            onChange={(event) =>
                              updateStatus.mutate({
                                id: order.id_venta,
                                estado: event.target.value,
                              })
                            }
                            aria-label={`Cambiar estado del pedido ${formatOrderNumber(order)}`}
                            disabled={updateStatus.isPending}
                            className="w-36"
                          >
                            {currentStatus &&
                              !(currentStatus in ORDER_STATUS_META) && (
                                <option value={currentStatus}>
                                  {currentStatus}
                                </option>
                              )}
                            {Object.keys(ORDER_STATUS_META).map((estado) => (
                              <option key={estado} value={estado}>
                                {estado}
                              </option>
                            ))}
                          </Select>

                          <Link
                            to={`/admin/orders/${order.id_venta}`}
                            className={cn(
                              buttonBaseClasses,
                              buttonVariantClasses.secondary,
                              'h-9 px-3 text-sm',
                            )}
                          >
                            <Eye
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                            Ver
                          </Link>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </section>
  )
}

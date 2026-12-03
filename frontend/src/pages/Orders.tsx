import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  CalendarDays,
  ChevronRight,
  Package,
  PackageCheck,
  RotateCcw,
  ShoppingBag,
  XCircle,
} from 'lucide-react'
import { api } from '../services/api'
import { useToast } from '../context/ToastContext'
import type { Order } from '../types'
import { cn } from '../utils/cn'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Price,
  Skeleton,
  formatCurrency,
} from '../components/ui'
import { buttonBaseClasses, buttonVariantClasses } from '../components/ui/buttonStyles'
import {
  canCancelOrder,
  canReturnOrder,
  formatOrderDate,
  formatOrderNumber,
  getOrderStatus,
} from '../utils/orders'

type OrderAction = 'cancel' | 'return'

function readApiError(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (
      error as {
        response?: { data?: { error?: string; message?: string } }
      }
    ).response
    return response?.data?.error ?? response?.data?.message ?? fallback
  }

  return fallback
}

function OrdersSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      {Array.from({ length: 3 }, (_, index) => (
        <Card key={index} padding="none" className="overflow-hidden">
          <div className="flex items-center justify-between gap-4 border-b border-line bg-sand/30 px-5 py-4">
            <div className="flex items-center gap-3">
              <Skeleton variant="circle" className="h-11 w-11" />
              <div className="space-y-2">
                <Skeleton variant="text" className="h-3 w-20" />
                <Skeleton variant="text" className="h-5 w-36" />
              </div>
            </div>
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>
          <div className="space-y-4 p-5">
            <Skeleton variant="text" className="w-2/3" />
            <Skeleton className="h-16 w-full rounded-control" />
            <Skeleton className="h-16 w-full rounded-control" />
          </div>
        </Card>
      ))}
    </div>
  )
}

export default function Orders() {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null)

  const ordersQuery = useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      const res = await api.get<Order[]>('/orders')
      return res.data
    },
  })

  const action = useMutation({
    mutationFn: async ({ id, type }: { id: number; type: OrderAction }) => {
      await api.post(`/orders/${id}/${type}`)
      return { id, type }
    },
    onSuccess: ({ type }) => {
      setOrderToCancel(null)
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
      toast.success(
        type === 'cancel' ? 'Pedido cancelado' : 'Devolución solicitada',
        type === 'cancel'
          ? 'El pedido se canceló correctamente.'
          : 'Recibimos tu solicitud de devolución.',
      )
    },
    onError: (error: unknown, variables) => {
      setOrderToCancel(null)
      toast.error(
        variables.type === 'cancel'
          ? 'No pudimos cancelar el pedido'
          : 'No pudimos solicitar la devolución',
        readApiError(error, 'Intenta nuevamente en unos momentos.'),
      )
    },
  })

  const orders = ordersQuery.data ?? []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">
            Mis pedidos
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">
            Revisa el estado, los productos y el total de cada compra.
          </p>
        </div>

        {orders.length > 0 && (
          <p className="text-sm text-ink-muted">
            {orders.length === 1
              ? '1 pedido registrado'
              : `${orders.length} pedidos registrados`}
          </p>
        )}
      </div>

      {ordersQuery.isLoading && <OrdersSkeleton />}

      {ordersQuery.isError && (
        <ErrorState
          title="No pudimos cargar tus pedidos"
          description="Revisa tu conexión y vuelve a intentarlo."
          onRetry={() => ordersQuery.refetch()}
        />
      )}

      {!ordersQuery.isLoading &&
        !ordersQuery.isError &&
        orders.length === 0 && (
          <EmptyState
            icon={<ShoppingBag className="h-6 w-6" aria-hidden="true" />}
            title="Aún no tienes pedidos"
            description="Cuando compres tu primera gorra, aquí podrás seguir el estado de tu pedido."
            action={
              <Link
                to="/catalog"
                className={cn(
                  buttonBaseClasses,
                  buttonVariantClasses.primary,
                  'h-10 px-4 text-sm',
                )}
              >
                Explorar catálogo
              </Link>
            }
          />
        )}

      {orders.length > 0 && (
        <div className="space-y-4">
          {orders.map((order) => {
            const statusName = order.estado_venta?.nombre_estado ?? ''
            const status = getOrderStatus(statusName)
            const canCancel = canCancelOrder(statusName)
            const canReturn = canReturnOrder(statusName)
            const details = order.venta_detalle ?? []
            const visibleDetails = details.slice(0, 3)
            const remaining = details.length - visibleDetails.length
            const createdAt = formatOrderDate(order.fecha_creacion)
            const isActingOnOrder =
              action.isPending && action.variables?.id === order.id_venta

            return (
              <Card key={order.id_venta} padding="none" className="overflow-hidden">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line bg-sand/30 px-5 py-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Package className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
                        Pedido
                      </p>
                      <h3 className="truncate font-display text-lg font-bold text-ink">
                        {formatOrderNumber(order)}
                      </h3>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-ink-muted">
                        <CalendarDays
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        <span>{createdAt.date}</span>
                        {createdAt.time && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{createdAt.time}</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <Badge variant={status.variant} size="md">
                    {status.label}
                  </Badge>
                </div>

                <div className="px-5 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm leading-relaxed text-ink-muted">
                      {status.description}
                    </p>
                    <p className="text-xs font-medium text-ink-muted">
                      {details.length === 1
                        ? '1 producto'
                        : `${details.length} productos`}
                    </p>
                  </div>

                  {details.length === 0 ? (
                    <p className="mt-4 text-sm text-ink-muted">
                      No hay productos registrados en este pedido.
                    </p>
                  ) : (
                    <>
                      <ul className="mt-4 divide-y divide-line">
                        {visibleDetails.map((detail) => {
                          const name =
                            detail.producto?.nombre_producto ??
                            `Producto #${detail.id_producto}`

                          return (
                            <li
                              key={detail.id_venta_detalle}
                              className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                            >
                              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-control border border-line bg-sand">
                                {detail.producto?.imagen_url ? (
                                  <img
                                    src={detail.producto.imagen_url}
                                    alt={name}
                                    loading="lazy"
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center text-ink-muted">
                                    <Package
                                      className="h-5 w-5"
                                      aria-hidden="true"
                                    />
                                  </div>
                                )}
                              </div>

                              <div className="min-w-0 flex-1">
                                <p className="line-clamp-2 text-sm font-medium text-ink">
                                  {name}
                                </p>
                                <p className="mt-0.5 text-xs text-ink-muted">
                                  Cantidad: {detail.cantidad}
                                </p>
                              </div>

                              <p className="shrink-0 text-sm font-semibold text-ink tabular-nums">
                                {formatCurrency(detail.subtotal)}
                              </p>
                            </li>
                          )
                        })}
                      </ul>

                      {remaining > 0 && (
                        <p className="mt-3 text-xs font-medium text-ink-muted">
                          y {remaining}{' '}
                          {remaining === 1
                            ? 'producto más'
                            : 'productos más'}
                        </p>
                      )}
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-end justify-between gap-4 border-t border-line bg-sand/20 px-5 py-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                      Total del pedido
                    </p>
                    <Price amount={order.total_venta} size="lg" className="mt-1" />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {canCancel && (
                      <Button
                        variant="ghost"
                        size="sm"
                        loading={isActingOnOrder}
                        disabled={action.isPending}
                        onClick={() => setOrderToCancel(order)}
                        leftIcon={
                          <XCircle
                            className="h-4 w-4"
                            aria-hidden="true"
                          />
                        }
                        className="text-danger hover:bg-danger/10"
                      >
                        Cancelar pedido
                      </Button>
                    )}

                    {canReturn && (
                      <Button
                        variant="ghost"
                        size="sm"
                        loading={isActingOnOrder}
                        disabled={action.isPending}
                        onClick={() =>
                          action.mutate({
                            id: order.id_venta,
                            type: 'return',
                          })
                        }
                        leftIcon={
                          <RotateCcw
                            className="h-4 w-4"
                            aria-hidden="true"
                          />
                        }
                      >
                        Devolver pedido
                      </Button>
                    )}

                    <Link
                      to={`/account/orders/${order.id_venta}`}
                      className={cn(
                        buttonBaseClasses,
                        buttonVariantClasses.secondary,
                        'h-9 px-3 text-sm',
                      )}
                    >
                      {status.variant === 'success' ? (
                        <PackageCheck
                          className="h-4 w-4"
                          aria-hidden="true"
                        />
                      ) : (
                        <Package className="h-4 w-4" aria-hidden="true" />
                      )}
                      Ver detalle
                      <ChevronRight
                        className="h-4 w-4"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(orderToCancel)}
        onClose={() => {
          if (!action.isPending) setOrderToCancel(null)
        }}
        onConfirm={() => {
          if (orderToCancel) {
            action.mutate({
              id: orderToCancel.id_venta,
              type: 'cancel',
            })
          }
        }}
        title="Cancelar pedido"
        message={
          <>
            ¿Seguro que quieres cancelar el pedido{' '}
            <span className="font-semibold text-ink">
              {orderToCancel ? formatOrderNumber(orderToCancel) : ''}
            </span>
            ? El pedido se marcará como cancelado y no podrá reactivarse.
          </>
        }
        confirmLabel="Cancelar pedido"
        cancelLabel="Conservar pedido"
        loading={action.isPending && action.variables?.type === 'cancel'}
      />
    </div>
  )
}

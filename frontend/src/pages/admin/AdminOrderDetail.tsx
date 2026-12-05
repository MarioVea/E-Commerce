import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRightLeft,
  CalendarDays,
  Check,
  CreditCard,
  History,
  MapPin,
  Package,
  Phone,
  Ticket,
  Truck,
  User,
} from 'lucide-react'
import { api } from '../../services/api'
import type { Order } from '../../types'
import { cn } from '../../utils/cn'
import { OrderStatusDialog } from '../../components/admin/OrderStatusDialog'
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ErrorState,
  Price,
  Skeleton,
  formatCurrency,
} from '../../components/ui'
import { buttonBaseClasses, buttonVariantClasses } from '../../components/ui/buttonStyles'
import {
  formatOrderDate,
  formatOrderNumber,
  getNextOrderStatuses,
  getOrderStatus,
} from '../../utils/orders'

function readApiFailure(error: unknown): { message: string; status?: number } {
  const fallback = 'No pudimos cargar el detalle del pedido.'

  if (typeof error !== 'object' || error === null || !('response' in error)) {
    return { message: fallback }
  }

  const response = (
    error as {
      response?: {
        status?: number
        data?: { error?: string; message?: string }
      }
    }
  ).response

  return {
    message: response?.data?.error ?? response?.data?.message ?? fallback,
    status: response?.status,
  }
}

function formatDate(value?: string | null): string {
  if (!value) return 'Pendiente'
  return formatOrderDate(value).date
}

function AdminOrderDetailSkeleton() {
  return (
    <div className="space-y-6" aria-hidden="true">
      <div className="space-y-3">
        <Skeleton variant="text" className="h-4 w-40" />
        <Skeleton variant="text" className="h-9 w-64" />
        <Skeleton variant="text" className="w-52" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Skeleton className="h-64 rounded-card" />
          <Skeleton className="h-80 rounded-card" />
        </div>
        <div className="space-y-6">
          <Skeleton className="h-44 rounded-card" />
          <Skeleton className="h-60 rounded-card" />
          <Skeleton className="h-72 rounded-card" />
        </div>
      </div>
    </div>
  )
}

export default function AdminOrderDetail() {
  const { id } = useParams<{ id: string }>()
  const orderId = Number(id)
  const isValidId = Number.isInteger(orderId) && orderId > 0
  const [statusDialogOpen, setStatusDialogOpen] = useState(false)

  const orderQuery = useQuery({
    queryKey: ['admin-order', orderId],
    enabled: isValidId,
    queryFn: async () => {
      const res = await api.get<Order>(`/admin/orders/${orderId}`)
      return res.data
    },
  })

  if (!isValidId) {
    return (
      <ErrorState
        title="Pedido no encontrado"
        description="El enlace no corresponde a un pedido válido."
        action={
          <Link
            to="/admin/orders"
            className={cn(
              buttonBaseClasses,
              buttonVariantClasses.primary,
              'h-10 px-4 text-sm',
            )}
          >
            Volver a pedidos
          </Link>
        }
      />
    )
  }

  if (orderQuery.isLoading) {
    return <AdminOrderDetailSkeleton />
  }

  if (orderQuery.isError || !orderQuery.data) {
    const failure = readApiFailure(orderQuery.error)
    const notFound = failure.status === 404

    return (
      <ErrorState
        title={
          notFound ? 'Pedido no encontrado' : 'No pudimos cargar el pedido'
        }
        description={
          notFound
            ? 'El pedido solicitado no existe o fue eliminado.'
            : failure.message
        }
        onRetry={notFound ? undefined : () => orderQuery.refetch()}
        action={
          <Link
            to="/admin/orders"
            className={cn(
              buttonBaseClasses,
              buttonVariantClasses.secondary,
              'h-10 px-4 text-sm',
            )}
          >
            Volver a pedidos
          </Link>
        }
      />
    )
  }

  const order = orderQuery.data
  const statusName = order.estado_venta?.nombre_estado ?? null
  const status = getOrderStatus(statusName)
  const canChangeStatus = getNextOrderStatuses(statusName).length > 0
  const createdAt = formatOrderDate(order.fecha_creacion)
  const details = order.venta_detalle ?? []
  const itemCount = details.reduce((sum, detail) => sum + detail.cantidad, 0)

  const history = [...(order.estado_historial ?? [])].reverse()
  const timeline =
    history.length > 0
      ? history.map((entry) => ({
          id: String(entry.id_historial),
          estado: entry.estado_venta?.nombre_estado ?? null,
          nota: entry.nota,
          fecha: entry.fecha_cambio,
        }))
      : [
          {
            id: 'creacion',
            estado: statusName,
            nota: 'Pedido registrado',
            fecha: order.fecha_creacion,
          },
        ]

  const cityLine = [order.envio_ciudad, order.envio_provincia]
    .filter(Boolean)
    .join(', ')
  const postalLine = [order.envio_codigo_postal, order.envio_pais]
    .filter(Boolean)
    .join(' · ')

  const subtotal = order.subtotal ?? order.total_venta
  const discount = order.descuento ?? 0
  const shippingCost = order.costo_envio ?? 0
  const taxes = order.impuestos ?? 0
  const cliente = order.usuario

  return (
    <section className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Administración', to: '/admin' },
          { label: 'Pedidos', to: '/admin/orders' },
          { label: formatOrderNumber(order) },
        ]}
      />

      <div>
        <Link
          to="/admin/orders"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver a pedidos
        </Link>

        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Package className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
                Detalle del pedido
              </p>
              <h1 className="mt-1 truncate font-display text-2xl font-bold text-ink sm:text-3xl">
                {formatOrderNumber(order)}
              </h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm text-ink-muted">
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
                Realizado el {createdAt.full}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start gap-2 sm:items-end">
            <Badge variant={status.variant} size="md">
              {status.label}
            </Badge>
            {canChangeStatus && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setStatusDialogOpen(true)}
                leftIcon={
                  <ArrowRightLeft
                    className="h-4 w-4"
                    aria-hidden="true"
                  />
                }
              >
                Cambiar estado
              </Button>
            )}
            <p className="max-w-xs text-xs text-ink-muted sm:text-right">
              {status.description}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] xl:items-start">
        <div className="space-y-6">
          <Card>
            <CardHeader className="items-start">
              <div>
                <CardTitle>Productos</CardTitle>
                <p className="mt-1 text-sm text-ink-muted">
                  {itemCount === 1
                    ? '1 artículo en este pedido'
                    : `${itemCount} artículos en este pedido`}
                </p>
              </div>
            </CardHeader>

            <CardContent>
              {details.length === 0 ? (
                <p className="text-sm text-ink-muted">
                  No hay productos registrados en este pedido.
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {details.map((detail) => {
                    const name =
                      detail.producto?.nombre_producto ??
                      `Producto #${detail.id_producto}`

                    return (
                      <li
                        key={detail.id_venta_detalle}
                        className="flex items-center gap-3 py-4 first:pt-0 last:pb-0"
                      >
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-control border border-line bg-sand">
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
                                className="h-6 w-6"
                                aria-hidden="true"
                              />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-ink">
                            {name}
                          </p>
                          <p className="mt-0.5 text-xs text-ink-muted">
                            {detail.cantidad} ×{' '}
                            {formatCurrency(detail.precio)}
                          </p>
                        </div>

                        <p className="shrink-0 text-sm font-semibold text-ink tabular-nums">
                          {formatCurrency(detail.subtotal)}
                        </p>
                      </li>
                    )
                  })}
                </ul>
              )}

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
                <span className="text-sm font-medium text-ink-muted">
                  Total de productos
                </span>
                <Price amount={subtotal} size="md" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="items-start">
              <div className="flex items-center gap-2">
                <History className="h-5 w-5 text-primary" aria-hidden="true" />
                <CardTitle>Historial del pedido</CardTitle>
              </div>
            </CardHeader>

            <CardContent>
              <ol aria-label="Historial del pedido" className="mt-1">
                {timeline.map((entry, index) => {
                  const isCurrent = index === 0
                  const isLast = index === timeline.length - 1

                  return (
                    <li
                      key={`${entry.id}-${index}`}
                      className="relative flex gap-4 pb-6 last:pb-0"
                    >
                      {!isLast && (
                        <span
                          className="absolute left-[15px] top-8 h-[calc(100%-1.5rem)] w-px bg-line"
                          aria-hidden="true"
                        />
                      )}

                      <span
                        className={cn(
                          'relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border',
                          isCurrent
                            ? 'border-primary bg-primary text-cream shadow-soft'
                            : 'border-line bg-sand text-ink-muted',
                        )}
                      >
                        {isCurrent ? (
                          <Check className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <span
                            className="h-2 w-2 rounded-full bg-current"
                            aria-hidden="true"
                          />
                        )}
                      </span>

                      <div className="min-w-0 flex-1 pt-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-ink">
                            {entry.estado ?? 'Actualización del pedido'}
                          </p>
                          {isCurrent && (
                            <Badge variant={status.variant} size="sm">
                              Estado actual
                            </Badge>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {formatOrderDate(entry.fecha).full}
                        </p>
                        {entry.nota && (
                          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                            {entry.nota}
                          </p>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ol>
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-6">
          <Card variant="sand">
            <CardHeader className="items-start">
              <div className="flex items-center gap-2">
                <User className="h-5 w-5 text-primary" aria-hidden="true" />
                <CardTitle>Cliente</CardTitle>
              </div>
            </CardHeader>

            <CardContent>
              <p className="font-display text-base font-semibold text-ink">
                {cliente
                  ? `${cliente.nombre} ${cliente.primer_apellido} ${cliente.segundo_apellido ?? ''}`.trim()
                  : `Usuario #${order.id_usuario}`}
              </p>
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Cliente</dt>
                  <dd className="font-medium text-ink">
                    #{order.id_usuario}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Pedido</dt>
                  <dd className="font-medium text-ink">
                    #{order.id_venta}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="items-start">
              <div className="flex items-center gap-2">
                <Truck className="h-5 w-5 text-primary" aria-hidden="true" />
                <CardTitle>Envío</CardTitle>
              </div>
            </CardHeader>

            <CardContent>
              <dl className="space-y-3 text-sm">
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-ink-muted">Método</dt>
                  <dd className="text-right font-medium text-ink">
                    {order.metodo_envio?.nombre ?? 'Por definir'}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-ink-muted">Transportista</dt>
                  <dd className="text-right font-medium text-ink">
                    {order.transportista ?? 'Se asignará al enviar'}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-ink-muted">Número de guía</dt>
                  <dd className="text-right font-medium text-ink">
                    {order.numero_guia ?? 'Pendiente'}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-ink-muted">Fecha de envío</dt>
                  <dd className="text-right font-medium text-ink">
                    {formatDate(order.fecha_envio)}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-ink-muted">Fecha de entrega</dt>
                  <dd className="text-right font-medium text-ink">
                    {formatDate(order.fecha_entrega)}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 border-t border-line pt-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
                  Dirección de envío
                </p>
                <address className="mt-2 not-italic text-sm leading-relaxed text-ink-muted">
                  <span className="block font-medium text-ink">
                    {order.envio_destinatario ?? 'Destinatario no disponible'}
                  </span>
                  <span className="mt-1 block">
                    {order.envio_direccion ?? 'Dirección no disponible'}
                  </span>
                  {cityLine && <span className="block">{cityLine}</span>}
                  {postalLine && <span className="block">{postalLine}</span>}
                  {order.envio_telefono && (
                    <span className="mt-2 flex items-center gap-2">
                      <Phone
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      {order.envio_telefono}
                    </span>
                  )}
                </address>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="items-start">
              <div className="flex items-center gap-2">
                <CreditCard
                  className="h-5 w-5 text-primary"
                  aria-hidden="true"
                />
                <CardTitle>Tótales y pago</CardTitle>
              </div>
            </CardHeader>

            <CardContent>
              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Subtotal</dt>
                  <dd className="font-medium text-ink tabular-nums">
                    {formatCurrency(subtotal)}
                  </dd>
                </div>

                {discount > 0 && (
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-ink-muted">Descuento</dt>
                    <dd className="font-medium text-success tabular-nums">
                      −{formatCurrency(discount)}
                    </dd>
                  </div>
                )}

                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Envío</dt>
                  <dd className="font-medium text-ink tabular-nums">
                    {shippingCost === 0
                      ? 'Gratis'
                      : formatCurrency(shippingCost)}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Impuestos</dt>
                  <dd className="font-medium text-ink tabular-nums">
                    {formatCurrency(taxes)}
                  </dd>
                </div>

                <div className="flex items-end justify-between gap-4 border-t border-line pt-4">
                  <dt className="font-semibold text-ink">Total</dt>
                  <dd>
                    <Price amount={order.total_venta} size="lg" />
                  </dd>
                </div>
              </dl>

              <div className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
                <div className="flex items-start justify-between gap-4">
                  <span className="text-ink-muted">Método de pago</span>
                  <span className="text-right font-medium text-ink">
                    {order.metodo_pago?.nombre ?? 'No especificado'}
                  </span>
                </div>

                {order.cupon && (
                  <div className="flex items-start justify-between gap-4">
                    <span className="flex items-center gap-1.5 text-ink-muted">
                      <Ticket className="h-4 w-4" aria-hidden="true" />
                      Cupón
                    </span>
                    <span className="text-right font-medium text-ink">
                      {order.cupon.codigo}
                    </span>
                  </div>
                )}

                {order.promocion && (
                  <div className="flex items-start justify-between gap-4">
                    <span className="text-ink-muted">Promoción</span>
                    <span className="text-right font-medium text-ink">
                      {order.promocion.nombre}
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>

      <OrderStatusDialog
        order={statusDialogOpen ? order : null}
        onClose={() => setStatusDialogOpen(false)}
      />
    </section>
  )
}

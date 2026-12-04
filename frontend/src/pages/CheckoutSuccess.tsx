import { Link, useLocation, useParams } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  LifeBuoy,
  MapPin,
  Package,
  ShoppingBag,
  Truck,
} from 'lucide-react'
import { useOrderDetail } from '../hooks/useOrderDetail'
import type { OrderConfirmation } from '../types'
import { cn } from '../utils/cn'
import { formatCurrency } from '../components/ui'
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ErrorState,
  Price,
  Skeleton,
} from '../components/ui'
import { buttonBaseClasses, buttonVariantClasses } from '../components/ui/buttonStyles'
import {
  formatOrderDate,
  formatOrderNumber,
  getOrderStatus,
} from '../utils/orders'

interface CheckoutSuccessState {
  confirmation?: OrderConfirmation
}

const NEXT_STEPS = [
  {
    id: 'confirmado',
    title: 'Pedido confirmado',
    description: 'Registramos tu compra y reservamos tus productos.',
    icon: CheckCircle2,
  },
  {
    id: 'preparacion',
    title: 'Preparación',
    description: 'Estamos alistando tu pedido para el envío.',
    icon: Package,
  },
  {
    id: 'envio',
    title: 'Envío',
    description: 'Te compartiremos la guía cuando salga del almacén.',
    icon: Truck,
  },
  {
    id: 'entrega',
    title: 'Entrega',
    description: 'Recibirás tu compra en la dirección indicada.',
    icon: MapPin,
  },
]

function CheckoutSuccessSkeleton() {
  return (
    <div className="space-y-6" aria-hidden="true">
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-3">
        <Skeleton variant="circle" className="h-16 w-16" />
        <Skeleton variant="text" className="h-8 w-72" />
        <Skeleton variant="text" className="w-96 max-w-full" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Skeleton className="h-56 rounded-card" />
          <Skeleton className="h-64 rounded-card" />
        </div>
        <div className="space-y-6">
          <Skeleton className="h-52 rounded-card" />
          <Skeleton className="h-64 rounded-card" />
        </div>
      </div>
    </div>
  )
}

export default function CheckoutSuccess() {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const orderId = Number(id)
  const isValidId = Number.isInteger(orderId) && orderId > 0
  const confirmation = (location.state as CheckoutSuccessState | null)
    ?.confirmation
  const orderQuery = useOrderDetail(orderId, isValidId)

  const order = confirmation?.pedido ?? orderQuery.data?.order
  const tracking = orderQuery.data?.tracking

  if (!isValidId) {
    return (
      <ErrorState
        title="Pedido no encontrado"
        description="El enlace de confirmación no corresponde a un pedido válido."
        action={
          <Link
            to="/catalog"
            className={cn(
              buttonBaseClasses,
              buttonVariantClasses.primary,
              'h-10 px-4 text-sm',
            )}
          >
            Seguir comprando
          </Link>
        }
      />
    )
  }

  if (!order && orderQuery.isLoading) {
    return <CheckoutSuccessSkeleton />
  }

  if (!order) {
    return (
      <ErrorState
        title="No pudimos cargar la confirmación"
        description="Tu pedido pudo haberse registrado. Revisa el historial de tu cuenta o contacta a soporte."
        onRetry={() => orderQuery.refetch()}
        action={
          <Link
            to="/account/orders"
            className={cn(
              buttonBaseClasses,
              buttonVariantClasses.secondary,
              'h-10 px-4 text-sm',
            )}
          >
            Ir a mis pedidos
          </Link>
        }
      />
    )
  }

  const orderNumber = confirmation?.numero_pedido ?? formatOrderNumber(order)
  const status = getOrderStatus(
    tracking?.estado_actual ?? order.estado_venta?.nombre_estado,
  )
  const orderDate = formatOrderDate(
    confirmation?.fecha_confirmacion ?? order.fecha_creacion,
  )

  const summary = confirmation?.resumen
  const subtotal = order.subtotal ?? summary?.subtotal ?? order.total_venta
  const discount = order.descuento ?? summary?.descuento ?? 0
  const shippingCost = order.costo_envio ?? summary?.costo_envio ?? 0
  const taxes = order.impuestos ?? summary?.impuestos ?? 0
  const total = order.total_venta ?? summary?.total ?? 0

  const details = order.venta_detalle ?? []
  const itemCount =
    summary?.articulos ??
    details.reduce((sum, detail) => sum + detail.cantidad, 0)

  const cityLine = [order.envio_ciudad, order.envio_provincia]
    .filter(Boolean)
    .join(', ')
  const postalLine = [order.envio_codigo_postal, order.envio_pais]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className="space-y-8">
      <div className="mx-auto max-w-2xl text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success/10 text-success">
          <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
        </span>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
          Compra completada
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          ¡Gracias por tu compra!
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-ink-muted">
          Tu pedido{' '}
          <strong className="font-semibold text-ink">{orderNumber}</strong> quedó
          registrado correctamente. Te avisaremos cuando esté en camino.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Badge variant={status.variant} size="md">
            {status.label}
          </Badge>
          <Badge variant="neutral" size="md">
            <CalendarDays className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
            {orderDate.full}
          </Badge>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start">
        <div className="space-y-6">
          <Card>
            <CardHeader className="items-start">
              <div>
                <CardTitle>Tu pedido</CardTitle>
                <p className="mt-1 text-sm text-ink-muted">
                  {itemCount === 1
                    ? '1 artículo en este pedido'
                    : `${itemCount} artículos en este pedido`}
                </p>
              </div>
              <Badge variant="primary" size="sm">
                {orderNumber}
              </Badge>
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
                              <Package className="h-6 w-6" aria-hidden="true" />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-ink">{name}</p>
                          <p className="mt-0.5 text-xs text-ink-muted">
                            {detail.cantidad} × {formatCurrency(detail.precio)}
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
            </CardContent>
          </Card>

          <Card variant="sand">
            <CardHeader className="items-start">
              <div>
                <CardTitle>¿Qué sigue?</CardTitle>
                <p className="mt-1 text-sm text-ink-muted">
                  Este es el recorrido de tu pedido hasta la entrega.
                </p>
              </div>
            </CardHeader>

            <CardContent>
              <ol className="space-y-4">
                {NEXT_STEPS.map((step, index) => {
                  const StepIcon = step.icon
                  const isCurrent = index === 0

                  return (
                    <li key={step.id} className="flex items-start gap-3">
                      <span
                        className={cn(
                          'flex h-9 w-9 shrink-0 items-center justify-center rounded-full border',
                          isCurrent
                            ? 'border-primary bg-primary text-cream'
                            : 'border-line bg-cream text-ink-muted',
                        )}
                      >
                        <StepIcon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 pt-0.5">
                        <p className="text-sm font-semibold text-ink">
                          {step.title}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                          {step.description}
                        </p>
                      </div>
                    </li>
                  )
                })}
              </ol>
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader className="items-start">
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-primary" aria-hidden="true" />
                <CardTitle>Entrega</CardTitle>
              </div>
            </CardHeader>

            <CardContent>
              <address className="not-italic text-sm leading-relaxed text-ink-muted">
                <span className="block font-semibold text-ink">
                  {order.envio_destinatario ?? 'Destinatario no disponible'}
                </span>
                <span className="mt-1.5 block">
                  {order.envio_direccion ?? 'Dirección no disponible'}
                </span>
                {cityLine && <span className="block">{cityLine}</span>}
                {postalLine && <span className="block">{postalLine}</span>}
                {order.envio_telefono && (
                  <span className="mt-2 block">{order.envio_telefono}</span>
                )}
              </address>

              <dl className="mt-4 space-y-2.5 border-t border-line pt-4 text-sm">
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-ink-muted">Método de envío</dt>
                  <dd className="text-right font-medium text-ink">
                    {order.metodo_envio?.nombre ?? 'Por definir'}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-ink-muted">Fecha estimada</dt>
                  <dd className="text-right font-medium text-ink">
                    {tracking?.fecha_entrega
                      ? formatOrderDate(tracking.fecha_entrega).date
                      : 'Se confirmará al enviar'}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="items-start">
              <div className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-primary" aria-hidden="true" />
                <CardTitle>Resumen de pago</CardTitle>
              </div>
            </CardHeader>

            <CardContent>
              <dl className="space-y-2.5">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Subtotal</dt>
                  <dd className="font-medium text-ink tabular-nums">
                    {formatCurrency(subtotal)}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Descuento</dt>
                  <dd
                    className={cn(
                      'font-medium tabular-nums',
                      discount > 0 ? 'text-success' : 'text-ink-muted',
                    )}
                  >
                    {discount > 0
                      ? `-${formatCurrency(discount)}`
                      : formatCurrency(0)}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Envío</dt>
                  <dd className="font-medium text-ink tabular-nums">
                    {shippingCost <= 0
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

                <div className="flex items-baseline justify-between gap-4 border-t border-line pt-3">
                  <dt className="font-display text-base font-semibold text-ink">
                    Total
                  </dt>
                  <dd>
                    <Price amount={total} size="lg" />
                  </dd>
                </div>
              </dl>

              <p className="mt-4 text-xs text-ink-muted">
                Método de pago:{' '}
                <span className="font-medium text-ink">
                  {order.metodo_pago?.nombre ?? 'Por confirmar'}
                </span>
              </p>
            </CardContent>
          </Card>

          <div className="space-y-2.5">
            <Link
              to={`/account/orders/${order.id_venta}`}
              className={cn(
                buttonBaseClasses,
                buttonVariantClasses.primary,
                'h-11 w-full text-sm',
              )}
            >
              Ver detalle del pedido
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            <Link
              to="/catalog"
              className={cn(
                buttonBaseClasses,
                buttonVariantClasses.secondary,
                'h-11 w-full text-sm',
              )}
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Seguir comprando
            </Link>

            <Link
              to="/support"
              className={cn(
                buttonBaseClasses,
                buttonVariantClasses.ghost,
                'h-10 w-full text-sm',
              )}
            >
              <LifeBuoy className="h-4 w-4" aria-hidden="true" />
              Contactar a soporte
            </Link>
          </div>
        </aside>
      </div>
    </div>
  )
}

import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  CalendarDays,
  ChevronRight,
  MessageSquareText,
  Package,
  Receipt,
  RotateCcw,
} from 'lucide-react'
import { api } from '../services/api'
import type { ReturnRequest } from '../types'
import { cn } from '../utils/cn'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Price,
  Skeleton,
  Tabs,
  formatCurrency,
  type TabItem,
} from '../components/ui'
import { buttonBaseClasses, buttonVariantClasses } from '../components/ui/buttonStyles'
import { formatOrderDate, formatOrderNumber } from '../utils/orders'
import { getReturnStatus, isActiveReturn } from '../utils/returns'

type ReturnFilter = 'todas' | 'activas' | 'reembolsadas' | 'rechazadas'

function ReturnsSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      {Array.from({ length: 3 }, (_, index) => (
        <Card key={index} padding="none" className="overflow-hidden">
          <div className="flex items-center justify-between gap-4 border-b border-line bg-sand/30 px-5 py-4">
            <div className="flex items-center gap-3">
              <Skeleton variant="circle" className="h-11 w-11" />
              <div className="space-y-2">
                <Skeleton variant="text" className="h-3 w-24" />
                <Skeleton variant="text" className="h-5 w-40" />
              </div>
            </div>
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>
          <div className="space-y-4 p-5">
            <Skeleton variant="text" className="w-2/3" />
            <Skeleton className="h-16 w-full rounded-control" />
            <Skeleton className="h-12 w-full rounded-control" />
          </div>
        </Card>
      ))}
    </div>
  )
}

export default function Returns() {
  const [filter, setFilter] = useState<ReturnFilter>('todas')

  const returnsQuery = useQuery({
    queryKey: ['returns'],
    queryFn: async () => {
      const response = await api.get<ReturnRequest[]>('/account/returns')
      return response.data
    },
  })

  const returns = returnsQuery.data ?? []

  const counts = useMemo(() => {
    let activas = 0
    let reembolsadas = 0
    let rechazadas = 0

    for (const item of returns) {
      if (isActiveReturn(item.estado)) {
        activas += 1
      } else if (item.estado === 'reembolsada') {
        reembolsadas += 1
      } else if (item.estado === 'rechazada') {
        rechazadas += 1
      }
    }

    return {
      todas: returns.length,
      activas,
      reembolsadas,
      rechazadas,
    }
  }, [returns])

  const tabs: TabItem[] = [
    { id: 'todas', label: 'Todas', count: counts.todas },
    { id: 'activas', label: 'En proceso', count: counts.activas },
    { id: 'reembolsadas', label: 'Reembolsadas', count: counts.reembolsadas },
    { id: 'rechazadas', label: 'Rechazadas', count: counts.rechazadas },
  ]

  const filteredReturns = useMemo(() => {
    if (filter === 'todas') return returns
    if (filter === 'activas') {
      return returns.filter((item) => isActiveReturn(item.estado))
    }
    if (filter === 'reembolsadas') {
      return returns.filter((item) => item.estado === 'reembolsada')
    }
    return returns.filter((item) => item.estado === 'rechazada')
  }, [returns, filter])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">
            Mis devoluciones
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">
            Consulta el estado de tus solicitudes y el monto reembolsado.
          </p>
        </div>

        {returns.length > 0 && (
          <p className="text-sm text-ink-muted">
            {returns.length === 1
              ? '1 solicitud registrada'
              : `${returns.length} solicitudes registradas`}
          </p>
        )}
      </div>

      {returnsQuery.isLoading && <ReturnsSkeleton />}

      {returnsQuery.isError && (
        <ErrorState
          title="No pudimos cargar tus devoluciones"
          description="Revisa tu conexión y vuelve a intentarlo."
          onRetry={() => returnsQuery.refetch()}
        />
      )}

      {!returnsQuery.isLoading &&
        !returnsQuery.isError &&
        returns.length === 0 && (
          <EmptyState
            icon={<RotateCcw className="h-6 w-6" aria-hidden="true" />}
            title="Aún no tienes devoluciones"
            description="Si necesitas devolver un producto de un pedido entregado, puedes iniciar la solicitud desde el detalle de tu pedido."
            action={
              <Link
                to="/account/orders"
                className={cn(
                  buttonBaseClasses,
                  buttonVariantClasses.primary,
                  'h-10 px-4 text-sm',
                )}
              >
                Ver mis pedidos
              </Link>
            }
          />
        )}

      {!returnsQuery.isLoading &&
        !returnsQuery.isError &&
        returns.length > 0 && (
          <>
            <Tabs
              items={tabs}
              value={filter}
              onChange={(next) => setFilter(next as ReturnFilter)}
            />

            {filteredReturns.length === 0 ? (
              <EmptyState
                icon={<RotateCcw className="h-6 w-6" aria-hidden="true" />}
                title="No hay solicitudes en esta categoría"
                description="Prueba seleccionando otro filtro para revisar el resto de tu historial."
                action={
                  <Button
                    variant="secondary"
                    onClick={() => setFilter('todas')}
                  >
                    Ver todas las devoluciones
                  </Button>
                }
              />
            ) : (
              <div className="space-y-4">
                {filteredReturns.map((item) => {
                  const status = getReturnStatus(item.estado)
                  const requestedAt = formatOrderDate(item.fecha_solicitud)
                  const refundedAt = item.fecha_reembolso
                    ? formatOrderDate(item.fecha_reembolso)
                    : null
                  const resolvedAt = item.fecha_resolucion
                    ? formatOrderDate(item.fecha_resolucion)
                    : null
                  const details = item.detalle ?? []
                  const hasRefund =
                    item.estado === 'reembolsada' ||
                    item.monto_reembolsado > 0

                  return (
                    <Card
                      key={item.id_solicitud}
                      padding="none"
                      className="overflow-hidden"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line bg-sand/30 px-5 py-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <RotateCcw
                              className="h-5 w-5"
                              aria-hidden="true"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
                              Devolución #{item.id_solicitud}
                            </p>
                            <h3 className="truncate font-display text-lg font-bold text-ink">
                              Pedido {formatOrderNumber({ id_venta: item.id_venta })}
                            </h3>
                            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-ink-muted">
                              <CalendarDays
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Solicitada el {requestedAt.date}</span>
                              {requestedAt.time && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{requestedAt.time}</span>
                                </>
                              )}
                            </p>
                          </div>
                        </div>

                        <Badge variant={status.variant} size="md">
                          {status.label}
                        </Badge>
                      </div>

                      <div className="space-y-4 px-5 py-4">
                        <p className="text-sm leading-relaxed text-ink-muted">
                          {status.description}
                        </p>

                        <div className="rounded-control border border-line bg-sand/25 px-4 py-3 text-sm">
                          <p className="font-medium text-ink">
                            Motivo:{' '}
                            <span className="font-normal text-ink-muted">
                              {item.motivo}
                            </span>
                          </p>
                          {item.descripcion && (
                            <p className="mt-1.5 leading-relaxed text-ink-muted">
                              {item.descripcion}
                            </p>
                          )}
                        </div>

                        {item.notas && (
                          <div
                            className={cn(
                              'flex items-start gap-2.5 rounded-control border px-4 py-3 text-sm',
                              item.estado === 'rechazada'
                                ? 'border-danger/30 bg-danger/5 text-ink'
                                : 'border-line bg-cream text-ink',
                            )}
                          >
                            <MessageSquareText
                              className={cn(
                                'mt-0.5 h-4 w-4 shrink-0',
                                item.estado === 'rechazada'
                                  ? 'text-danger'
                                  : 'text-primary',
                              )}
                              aria-hidden="true"
                            />
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                                Respuesta del equipo
                              </p>
                              <p className="mt-1 leading-relaxed text-ink">
                                {item.notas}
                              </p>
                            </div>
                          </div>
                        )}

                        {details.length > 0 && (
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                              Productos incluidos
                            </p>
                            <ul className="mt-3 divide-y divide-line">
                              {details.map((line) => {
                                const product = line.venta_detalle?.producto
                                const name =
                                  product?.nombre_producto ??
                                  `Producto #${
                                    line.venta_detalle?.id_producto ??
                                    line.id_venta_detalle
                                  }`

                                return (
                                  <li
                                    key={line.id_devolucion_detalle}
                                    className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                                  >
                                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-control border border-line bg-sand">
                                      {product?.imagen_url ? (
                                        <img
                                          src={product.imagen_url}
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
                                        Cantidad devuelta: {line.cantidad}
                                      </p>
                                    </div>

                                    <p className="shrink-0 text-sm font-semibold text-ink tabular-nums">
                                      {formatCurrency(line.monto)}
                                    </p>
                                  </li>
                                )
                              })}
                            </ul>
                          </div>
                        )}

                        {(hasRefund ||
                          item.metodo_reembolso ||
                          item.referencia_reembolso ||
                          resolvedAt) && (
                          <dl className="grid gap-3 rounded-control border border-line bg-sand/20 px-4 py-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
                            {resolvedAt && (
                              <div>
                                <dt className="font-semibold uppercase tracking-[0.12em] text-ink-muted">
                                  Fecha de resolución
                                </dt>
                                <dd className="mt-1 font-medium text-ink">
                                  {resolvedAt.date}
                                </dd>
                              </div>
                            )}
                            {refundedAt && (
                              <div>
                                <dt className="font-semibold uppercase tracking-[0.12em] text-ink-muted">
                                  Fecha de reembolso
                                </dt>
                                <dd className="mt-1 font-medium text-ink">
                                  {refundedAt.date}
                                </dd>
                              </div>
                            )}
                            {item.metodo_reembolso && (
                              <div>
                                <dt className="font-semibold uppercase tracking-[0.12em] text-ink-muted">
                                  Método de reembolso
                                </dt>
                                <dd className="mt-1 font-medium text-ink">
                                  {item.metodo_reembolso}
                                </dd>
                              </div>
                            )}
                            {item.referencia_reembolso && (
                              <div>
                                <dt className="font-semibold uppercase tracking-[0.12em] text-ink-muted">
                                  Referencia
                                </dt>
                                <dd className="mt-1 flex items-center gap-1 font-medium text-ink">
                                  <Receipt
                                    className="h-3.5 w-3.5 text-ink-muted"
                                    aria-hidden="true"
                                  />
                                  <span>{item.referencia_reembolso}</span>
                                </dd>
                              </div>
                            )}
                          </dl>
                        )}
                      </div>

                      <div className="flex flex-wrap items-end justify-between gap-4 border-t border-line bg-sand/20 px-5 py-4">
                        <div className="flex flex-wrap items-end gap-6">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                              Monto solicitado
                            </p>
                            <Price
                              amount={item.monto_solicitado}
                              size="md"
                              className="mt-1"
                            />
                          </div>

                          <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                              Monto reembolsado
                            </p>
                            {hasRefund ? (
                              <Price
                                amount={item.monto_reembolsado}
                                size="lg"
                                className="mt-1 text-success"
                              />
                            ) : (
                              <p className="mt-1 text-sm font-semibold text-ink-muted">
                                {item.estado === 'rechazada'
                                  ? 'No aplica'
                                  : 'Pendiente'}
                              </p>
                            )}
                          </div>
                        </div>

                        <Link
                          to={`/account/orders/${item.id_venta}`}
                          className={cn(
                            buttonBaseClasses,
                            buttonVariantClasses.secondary,
                            'h-9 px-3 text-sm',
                          )}
                        >
                          <Package className="h-4 w-4" aria-hidden="true" />
                          Ver pedido
                          <ChevronRight
                            className="h-4 w-4"
                            aria-hidden="true"
                          />
                        </Link>
                      </div>
                    </Card>
                  )
                })}
              </div>
            )}
          </>
        )}
    </div>
  )
}

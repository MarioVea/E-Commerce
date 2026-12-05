import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarDays,
  CheckCircle2,
  Eye,
  Package,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Ticket,
  X,
} from 'lucide-react'
import { api } from '../../services/api'
import type { ReturnRequest } from '../../types'
import { cn } from '../../utils/cn'
import {
  formatOrderDate,
  formatOrderNumber,
} from '../../utils/orders'
import {
  getReturnStatus,
  isActiveReturn,
  RETURN_STATUS_META,
} from '../../utils/returns'
import { ReturnResolutionDialog } from '../../components/admin/ReturnResolutionDialog'
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  EmptyState,
  Input,
  Select,
  Skeleton,
  formatCurrency,
} from '../../components/ui'
import { buttonBaseClasses, buttonVariantClasses } from '../../components/ui/buttonStyles'

const EMPTY_FILTERS = {
  busqueda: '',
  estado: '',
  desde: '',
  hasta: '',
}

function toDateKey(value?: string | null): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export default function AdminReturns() {
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS })
  const [resolutionTarget, setResolutionTarget] =
    useState<ReturnRequest | null>(null)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-returns'],
    queryFn: async () => {
      const res = await api.get<ReturnRequest[]>('/admin/returns')
      return res.data
    },
  })

  const allReturns = data ?? []
  const term = filters.busqueda.trim().toLowerCase()

  const returns = allReturns.filter((request) => {
    const matchesSearch =
      !term ||
      String(request.id_solicitud).includes(term) ||
      String(request.id_venta).includes(term) ||
      request.motivo.toLowerCase().includes(term) ||
      (request.descripcion ?? '').toLowerCase().includes(term)

    const matchesStatus = !filters.estado || request.estado === filters.estado

    const dateKey = toDateKey(request.fecha_solicitud)
    const matchesFrom = !filters.desde || dateKey >= filters.desde
    const matchesTo = !filters.hasta || dateKey <= filters.hasta

    return matchesSearch && matchesStatus && matchesFrom && matchesTo
  })

  const hasFilters =
    Boolean(filters.busqueda) ||
    Boolean(filters.estado) ||
    Boolean(filters.desde) ||
    Boolean(filters.hasta)

  const pendientes = allReturns.filter(
    (request) => request.estado === 'pendiente',
  ).length
  const enProceso = allReturns.filter((request) =>
    ['aprobada', 'recibida'].includes(request.estado),
  ).length
  const reembolsadas = allReturns.filter(
    (request) => request.estado === 'reembolsada',
  ).length
  const montoSolicitado = allReturns
    .filter((request) => request.estado !== 'rechazada')
    .reduce((total, request) => total + request.monto_solicitado, 0)

  const summary = [
    {
      label: 'Solicitudes',
      value: allReturns.length,
      icon: RotateCcw,
      tone: 'text-primary bg-primary/10',
    },
    {
      label: 'Pendientes',
      value: pendientes,
      icon: CalendarDays,
      tone: 'text-warning bg-warning/10',
    },
    {
      label: 'En proceso',
      value: enProceso,
      icon: Package,
      tone: 'text-olive bg-olive/10',
    },
    {
      label: 'Reembolsadas',
      value: reembolsadas,
      icon: CheckCircle2,
      tone: 'text-success bg-success/10',
    },
  ]

  return (
    <section className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Administración', to: '/admin' },
          { label: 'Devoluciones' },
        ]}
      />

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
          Operación
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
          Devoluciones
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-muted">
          Revisa las solicitudes de devolución enviadas por los clientes, su
          motivo y el monto solicitado.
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
              <div>
                <p className="text-xs text-ink-muted">{item.label}</p>
                <p className="font-display text-xl font-bold text-ink">
                  {item.value}
                </p>
              </div>
            </Card>
          )
        })}
      </div>

      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal
                className="h-4 w-4 text-ink-muted"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-ink">Filtros</p>
            </div>
            <p className="flex items-center gap-1.5 text-xs text-ink-muted">
              <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
              Monto solicitado vigente: {formatCurrency(montoSolicitado)}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Input
              type="search"
              value={filters.busqueda}
              onChange={(event) =>
                setFilters({ ...filters, busqueda: event.target.value })
              }
              placeholder="Solicitud, pedido o motivo"
              aria-label="Buscar devoluciones"
              leftSlot={<Search className="h-4 w-4" aria-hidden="true" />}
            />

            <Select
              value={filters.estado}
              onChange={(event) =>
                setFilters({ ...filters, estado: event.target.value })
              }
              aria-label="Filtrar por estado de devolución"
            >
              <option value="">Todos los estados</option>
              {Object.keys(RETURN_STATUS_META).map((estado) => (
                <option key={estado} value={estado}>
                  {getReturnStatus(estado).label}
                </option>
              ))}
            </Select>

            <Input
              type="date"
              value={filters.desde}
              max={filters.hasta || undefined}
              onChange={(event) =>
                setFilters({ ...filters, desde: event.target.value })
              }
              aria-label="Fecha inicial"
              leftSlot={
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
              }
            />

            <Input
              type="date"
              value={filters.hasta}
              min={filters.desde || undefined}
              onChange={(event) =>
                setFilters({ ...filters, hasta: event.target.value })
              }
              aria-label="Fecha final"
              leftSlot={
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
              }
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <p className="text-xs text-ink-muted" aria-live="polite">
              Mostrando {returns.length} de {allReturns.length} solicitudes
            </p>
            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setFilters({ ...EMPTY_FILTERS })}
                leftIcon={<X className="h-4 w-4" aria-hidden="true" />}
              >
                Limpiar filtros
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {isError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
          <span>No se pudieron cargar las devoluciones.</span>
          <Button variant="ghost" size="sm" onClick={() => refetch()}>
            Reintentar
          </Button>
        </div>
      )}

      {isLoading ? (
        <Card padding="none" className="overflow-hidden">
          <div className="space-y-3 p-4" aria-hidden="true">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-14 rounded-control" />
            ))}
          </div>
        </Card>
      ) : returns.length === 0 ? (
        <EmptyState
          icon={<RotateCcw className="h-6 w-6" aria-hidden="true" />}
          title={
            hasFilters
              ? 'Sin coincidencias'
              : 'Aún no hay solicitudes de devolución'
          }
          description={
            hasFilters
              ? 'Ajusta los filtros o limpia la búsqueda para ver más solicitudes.'
              : 'Las solicitudes enviadas por los clientes aparecerán aquí.'
          }
          action={
            hasFilters ? (
              <Button
                variant="secondary"
                onClick={() => setFilters({ ...EMPTY_FILTERS })}
              >
                Limpiar filtros
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[60rem] text-left text-sm">
              <thead className="border-b border-line bg-sand/60 text-xs uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Solicitud</th>
                  <th className="px-4 py-3 font-semibold">Pedido</th>
                  <th className="px-4 py-3 font-semibold">Motivo</th>
                  <th className="px-4 py-3 font-semibold">Productos</th>
                  <th className="px-4 py-3 text-right font-semibold">Monto</th>
                  <th className="px-4 py-3 font-semibold">Estado</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {returns.map((request) => {
                  const status = getReturnStatus(request.estado)
                  const date = formatOrderDate(request.fecha_solicitud)
                  const details = request.detalle ?? []
                  const units = details.reduce(
                    (total, detail) => total + detail.cantidad,
                    0,
                  )
                  const isRefunded = request.estado === 'reembolsada'

                  return (
                    <tr
                      key={request.id_solicitud}
                      className="transition-colors hover:bg-sand/30"
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-ink">
                          SOL-{String(request.id_solicitud).padStart(5, '0')}
                        </p>
                        <p className="text-xs text-ink-muted">{date.full}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          to={`/admin/orders/${request.id_venta}`}
                          className="font-medium text-ink underline-offset-4 hover:text-primary hover:underline"
                        >
                          {formatOrderNumber({ id_venta: request.id_venta })}
                        </Link>
                        {request.venta && (
                          <p className="text-xs text-ink-muted">
                            {formatCurrency(request.venta.total_venta)}
                          </p>
                        )}
                      </td>
                      <td className="max-w-[18rem] px-4 py-3">
                        <p className="font-medium text-ink">{request.motivo}</p>
                        {request.descripcion && (
                          <p
                            className="mt-0.5 truncate text-xs text-ink-muted"
                            title={request.descripcion}
                          >
                            {request.descripcion}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-ink">
                          {units} {units === 1 ? 'unidad' : 'unidades'}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {details.length}{' '}
                          {details.length === 1 ? 'producto' : 'productos'}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <p className="font-display text-sm font-bold text-ink tabular-nums">
                          {formatCurrency(
                            isRefunded
                              ? request.monto_reembolsado
                              : request.monto_solicitado,
                          )}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {isRefunded ? 'Reembolsado' : 'Solicitado'}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={status.variant} size="sm">
                          {status.label}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          {isActiveReturn(request.estado) && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => setResolutionTarget(request)}
                              leftIcon={
                                <CheckCircle2
                                  className="h-4 w-4"
                                  aria-hidden="true"
                                />
                              }
                            >
                              Resolver
                            </Button>
                          )}
                          <Link
                            to={`/admin/orders/${request.id_venta}`}
                            className={cn(
                              buttonBaseClasses,
                              buttonVariantClasses.ghost,
                              'h-9 px-3 text-sm',
                            )}
                          >
                            <Eye
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                            Ver pedido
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

      <ReturnResolutionDialog
        request={resolutionTarget}
        onClose={() => setResolutionTarget(null)}
      />
    </section>
  )
}

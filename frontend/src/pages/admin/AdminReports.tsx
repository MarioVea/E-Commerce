import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import {
  BarChart3,
  CalendarDays,
  CircleDollarSign,
  Crown,
  Download,
  Package,
  Receipt,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react'
import { api } from '../../services/api'
import type {
  SalesReport,
  SalesSummary,
  TopProduct,
} from '../../types'
import { cn } from '../../utils/cn'
import { formatOrderDate } from '../../utils/orders'
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Select,
  Skeleton,
  formatCurrency,
} from '../../components/ui'

const ORDER_STATES = [
  'Pendiente',
  'Pagada',
  'Enviada',
  'Entregada',
  'Cancelada',
  'Devuelta',
]

function todayKey(): string {
  return new Date().toISOString().slice(0, 10)
}

function daysAgoKey(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return date.toISOString().slice(0, 10)
}

function downloadCsv(filename: string, rows: Array<Array<string | number>>): void {
  const content = rows
    .map((row) =>
      row
        .map((cell) => {
          const value = String(cell)
          return /[",\n;]/.test(value)
            ? `"${value.replace(/"/g, '""')}"`
            : value
        })
        .join(','),
    )
    .join('\r\n')

  const blob = new Blob([`\uFEFF${content}`], {
    type: 'text/csv;charset=utf-8;',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string
  value: string
  hint?: string
  icon: typeof CircleDollarSign
  tone: string
}) {
  return (
    <Card padding="sm" className="flex items-start gap-3">
      <span
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
          tone,
        )}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-ink-muted">{label}</p>
        <p className="truncate font-display text-xl font-bold text-ink">
          {value}
        </p>
        {hint && <p className="mt-0.5 text-xs text-ink-muted">{hint}</p>}
      </div>
    </Card>
  )
}

export default function AdminReports() {
  const [filters, setFilters] = useState({
    desde: daysAgoKey(29),
    hasta: todayKey(),
    estado: '',
  })

  const isRangeValid =
    !filters.desde || !filters.hasta || filters.desde <= filters.hasta

  const params: Record<string, string> = {}
  if (filters.desde) params.desde = filters.desde
  if (filters.hasta) params.hasta = filters.hasta
  if (filters.estado) params.estado = filters.estado

  const summaryQuery = useQuery({
    queryKey: ['admin-report-summary', params],
    enabled: isRangeValid,
    queryFn: async () => {
      const res = await api.get<SalesSummary>('/admin/reports/summary', {
        params,
      })
      return res.data
    },
  })

  const salesQuery = useQuery({
    queryKey: ['admin-report-sales', params],
    enabled: isRangeValid,
    queryFn: async () => {
      const res = await api.get<SalesReport>('/admin/reports/sales', {
        params,
      })
      return res.data
    },
  })

  const productsQuery = useQuery({
    queryKey: ['admin-report-products', params],
    enabled: isRangeValid,
    queryFn: async () => {
      const res = await api.get<TopProduct[]>('/admin/reports/products', {
        params: { ...params, limit: 10 },
      })
      return res.data
    },
  })

  const summary = summaryQuery.data
  const sales = salesQuery.data
  const topProducts = productsQuery.data ?? []

  const isLoading =
    summaryQuery.isLoading || salesQuery.isLoading || productsQuery.isLoading
  const hasError =
    summaryQuery.isError || salesQuery.isError || productsQuery.isError

  const refresh = () => {
    summaryQuery.refetch()
    salesQuery.refetch()
    productsQuery.refetch()
  }

  const totals = summary?.totales
  const byDay = sales?.por_dia ?? []
  const maxDayRevenue = Math.max(
    1,
    ...byDay.map((day) => day.ingresos_netos),
  )
  const maxUnits = Math.max(1, ...topProducts.map((p) => p.unidades))
  const totalStatusSales =
    summary?.por_estado.reduce((total, item) => total + item.ventas, 0) ?? 0

  function applyRange(days: number) {
    setFilters({
      ...filters,
      desde: daysAgoKey(days - 1),
      hasta: todayKey(),
    })
  }

  function exportSalesCsv() {
    if (byDay.length === 0) return

    downloadCsv(`ventas-${filters.desde}-a-${filters.hasta}.csv`, [
      ['Fecha', 'Ventas', 'Ingresos brutos', 'Ingresos netos'],
      ...byDay.map((day) => [
        day.fecha,
        day.ventas,
        day.ingresos.toFixed(2),
        day.ingresos_netos.toFixed(2),
      ]),
    ])
  }

  const hasResults =
    (totals?.ventas ?? 0) > 0 || byDay.length > 0 || topProducts.length > 0

  return (
    <section className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Administración', to: '/admin' },
          { label: 'Reportes' },
        ]}
      />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
            Analítica
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
            Reportes
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-muted">
            Consulta el desempeño de ventas, la evolución diaria y los
            productos más vendidos en el periodo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            onClick={refresh}
            disabled={isLoading || !isRangeValid}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            Actualizar
          </Button>
          <Button
            variant="secondary"
            onClick={exportSalesCsv}
            disabled={byDay.length === 0}
            leftIcon={<Download className="h-4 w-4" aria-hidden="true" />}
          >
            Exportar CSV
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal
                className="h-4 w-4 text-ink-muted"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-ink">Periodo</p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { label: '7 días', days: 7 },
                { label: '30 días', days: 30 },
                { label: '90 días', days: 90 },
              ].map((range) => (
                <Button
                  key={range.days}
                  variant="ghost"
                  size="sm"
                  onClick={() => applyRange(range.days)}
                >
                  {range.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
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

            <Select
              value={filters.estado}
              onChange={(event) =>
                setFilters({ ...filters, estado: event.target.value })
              }
              aria-label="Filtrar por estado de venta"
            >
              <option value="">Todos los estados</option>
              {ORDER_STATES.map((estado) => (
                <option key={estado} value={estado}>
                  {estado}
                </option>
              ))}
            </Select>
          </div>

          {!isRangeValid && (
            <p
              role="alert"
              className="rounded-control border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
            >
              La fecha inicial no puede ser posterior a la fecha final.
            </p>
          )}

          <p className="text-xs text-ink-muted" aria-live="polite">
            {filters.desde && filters.hasta
              ? `Mostrando datos del ${formatOrderDate(filters.desde).date} al ${formatOrderDate(filters.hasta).date}`
              : 'Selecciona un rango de fechas para acotar el reporte.'}
          </p>
        </CardContent>
      </Card>

      {hasError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
          <span>No se pudieron cargar los reportes.</span>
          <Button variant="ghost" size="sm" onClick={refresh}>
            Reintentar
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-hidden="true">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-20 rounded-card" />
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Ingresos netos"
            value={formatCurrency(totals?.ingresos_netos ?? 0)}
            hint={`Brutos: ${formatCurrency(totals?.ingresos_brutos ?? 0)}`}
            icon={CircleDollarSign}
            tone="text-success bg-success/10"
          />
          <KpiCard
            label="Ventas válidas"
            value={String(totals?.ventas_validas ?? 0)}
            hint={`${totals?.ventas ?? 0} ventas totales`}
            icon={ShoppingBag}
            tone="text-primary bg-primary/10"
          />
          <KpiCard
            label="Ticket promedio"
            value={formatCurrency(totals?.ticket_promedio ?? 0)}
            hint="Sobre ventas válidas"
            icon={Receipt}
            tone="text-olive bg-olive/10"
          />
          <KpiCard
            label="Canceladas / devueltas"
            value={String(
              (totals?.ventas_canceladas ?? 0) +
                (totals?.ventas_devueltas ?? 0),
            )}
            hint={`${totals?.ventas_canceladas ?? 0} canceladas · ${totals?.ventas_devueltas ?? 0} devueltas`}
            icon={RotateCcw}
            tone="text-danger bg-danger/10"
          />
        </div>
      )}

      {!isLoading && !hasError && !hasResults && (
        <EmptyState
          icon={<BarChart3 className="h-6 w-6" aria-hidden="true" />}
          title="Sin datos para el periodo"
          description="No hay ventas registradas con los filtros seleccionados. Prueba con otro rango de fechas."
          action={
            <Button variant="secondary" onClick={() => applyRange(30)}>
              Ver últimos 30 días
            </Button>
          }
        />
      )}

      {!isLoading && hasResults && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] xl:items-start">
          <div className="space-y-6">
            <Card>
              <CardHeader className="items-start">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <CardTitle>Ventas por día</CardTitle>
                    <p className="mt-1 text-sm text-ink-muted">
                      Ingresos netos agrupados por fecha.
                    </p>
                  </div>
                  <Badge variant="neutral" size="sm">
                    {byDay.length} {byDay.length === 1 ? 'día' : 'días'}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent>
                {byDay.length === 0 ? (
                  <p className="text-sm text-ink-muted">
                    No hay ventas en el periodo seleccionado.
                  </p>
                ) : (
                  <div className="max-h-[26rem] space-y-3 overflow-y-auto pr-1">
                    {byDay.map((day) => {
                      const width = Math.max(
                        2,
                        (day.ingresos_netos / maxDayRevenue) * 100,
                      )
                      const date = formatOrderDate(day.fecha)

                      return (
                        <div key={day.fecha}>
                          <div className="flex items-center justify-between gap-3 text-sm">
                            <span className="font-medium text-ink">
                              {date.date}
                            </span>
                            <span className="font-semibold text-ink tabular-nums">
                              {formatCurrency(day.ingresos_netos)}
                            </span>
                          </div>
                          <div className="mt-1.5 flex items-center gap-3">
                            <div className="h-2 flex-1 overflow-hidden rounded-pill bg-sand">
                              <div
                                className="h-full rounded-pill bg-primary"
                                style={{ width: `${width}%` }}
                                aria-hidden="true"
                              />
                            </div>
                            <span className="w-20 shrink-0 text-right text-xs text-ink-muted tabular-nums">
                              {day.ventas}{' '}
                              {day.ventas === 1 ? 'venta' : 'ventas'}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card padding="none" className="overflow-hidden">
              <CardHeader className="items-start">
                <div>
                  <CardTitle>Top productos</CardTitle>
                  <p className="mt-1 text-sm text-ink-muted">
                    Ordenados por unidades vendidas.
                  </p>
                </div>
              </CardHeader>

              {topProducts.length === 0 ? (
                <CardContent>
                  <p className="text-sm text-ink-muted">
                    No hay productos vendidos en el periodo.
                  </p>
                </CardContent>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[36rem] text-left text-sm">
                    <thead className="border-y border-line bg-sand/60 text-xs uppercase tracking-wider text-ink-muted">
                      <tr>
                        <th className="px-4 py-3 font-semibold">#</th>
                        <th className="px-4 py-3 font-semibold">Producto</th>
                        <th className="px-4 py-3 text-right font-semibold">
                          Unidades
                        </th>
                        <th className="px-4 py-3 text-right font-semibold">
                          Pedidos
                        </th>
                        <th className="px-4 py-3 text-right font-semibold">
                          Ingresos
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {topProducts.map((product, index) => (
                        <tr
                          key={product.id_producto}
                          className="transition-colors hover:bg-sand/30"
                        >
                          <td className="px-4 py-3">
                            <span
                              className={cn(
                                'flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold',
                                index === 0
                                  ? 'bg-warning/15 text-warning'
                                  : index === 1
                                    ? 'bg-sand text-ink-muted'
                                    : 'bg-primary/10 text-primary',
                              )}
                            >
                              {index === 0 ? (
                                <Crown
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              ) : (
                                index + 1
                              )}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-control border border-line bg-sand">
                                {product.imagen_url ? (
                                  <img
                                    src={product.imagen_url}
                                    alt={product.nombre_producto}
                                    loading="lazy"
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center text-ink-muted">
                                    <Package
                                      className="h-4 w-4"
                                      aria-hidden="true"
                                    />
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="max-w-[14rem] truncate font-medium text-ink">
                                  {product.nombre_producto}
                                </p>
                                <div className="mt-1 h-1 w-24 overflow-hidden rounded-pill bg-sand">
                                  <div
                                    className="h-full rounded-pill bg-olive"
                                    style={{
                                      width: `${Math.max(
                                        4,
                                        (product.unidades / maxUnits) * 100,
                                      )}%`,
                                    }}
                                    aria-hidden="true"
                                  />
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-ink tabular-nums">
                            {product.unidades}
                          </td>
                          <td className="px-4 py-3 text-right text-ink-muted tabular-nums">
                            {product.pedidos}
                          </td>
                          <td className="px-4 py-3 text-right font-display text-sm font-bold text-ink tabular-nums">
                            {formatCurrency(product.ingresos)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>

          <aside className="space-y-6">
            <Card>
              <CardHeader className="items-start">
                <div className="flex items-center gap-2">
                  <TrendingUp
                    className="h-5 w-5 text-primary"
                    aria-hidden="true"
                  />
                  <CardTitle>Ventas por estado</CardTitle>
                </div>
              </CardHeader>

              <CardContent>
                {!summary || summary.por_estado.length === 0 ? (
                  <p className="text-sm text-ink-muted">
                    No hay ventas para distribuir.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {summary.por_estado.map((item) => {
                      const share =
                        totalStatusSales > 0
                          ? (item.ventas / totalStatusSales) * 100
                          : 0

                      return (
                        <li key={item.estado}>
                          <div className="flex items-center justify-between gap-3 text-sm">
                            <span className="font-medium text-ink">
                              {item.estado}
                            </span>
                            <span className="text-ink-muted tabular-nums">
                              {item.ventas}{' '}
                              {item.ventas === 1 ? 'venta' : 'ventas'}
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-pill bg-sand">
                            <div
                              className="h-full rounded-pill bg-olive"
                              style={{ width: `${Math.max(2, share)}%` }}
                              aria-hidden="true"
                            />
                          </div>
                          <p className="mt-1 text-xs text-ink-muted tabular-nums">
                            {formatCurrency(item.ingresos)}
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
                  <CardTitle>Resumen del periodo</CardTitle>
                  <p className="mt-1 text-sm text-ink-muted">
                    Indicadores clave del rango seleccionado.
                  </p>
                </div>
              </CardHeader>

              <CardContent>
                <dl className="space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-ink-muted">Ventas totales</dt>
                    <dd className="font-semibold text-ink tabular-nums">
                      {totals?.ventas ?? 0}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-ink-muted">Ventas válidas</dt>
                    <dd className="font-semibold text-ink tabular-nums">
                      {totals?.ventas_validas ?? 0}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-ink-muted">Canceladas</dt>
                    <dd className="font-semibold text-danger tabular-nums">
                      {totals?.ventas_canceladas ?? 0}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-ink-muted">Devueltas</dt>
                    <dd className="font-semibold text-danger tabular-nums">
                      {totals?.ventas_devueltas ?? 0}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-t border-line pt-3">
                    <dt className="font-semibold text-ink">Ingresos netos</dt>
                    <dd className="font-display font-bold text-ink tabular-nums">
                      {formatCurrency(totals?.ingresos_netos ?? 0)}
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
          </aside>
        </div>
      )}
    </section>
  )
}

import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Boxes,
  DollarSign,
  LifeBuoy,
  Package,
  Percent,
  RefreshCw,
  RotateCcw,
  Shield,
  ShoppingCart,
  Ticket,
  Users,
} from 'lucide-react'
import { api } from '../../services/api'
import type { Order } from '../../types'
import { cn } from '../../utils/cn'
import {
  formatOrderDate,
  formatOrderNumber,
  getOrderStatus,
} from '../../utils/orders'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ErrorState,
  Skeleton,
  formatCurrency,
} from '../../components/ui'
import { buttonBaseClasses, buttonVariantClasses } from '../../components/ui/buttonStyles'

interface Stats {
  productos: number
  usuarios: number
  ventas: {
    total: number
    ingresos: number
    pendientes: number
    pagadas: number
    enviadas: number
    entregadas: number
    canceladas: number
    devueltas: number
  }
}

const QUICK_LINKS = [
  {
    to: '/admin/products',
    label: 'Productos',
    description: 'Catálogo y variantes',
    icon: Package,
  },
  {
    to: '/admin/inventory',
    label: 'Inventario',
    description: 'Stock y mínimos',
    icon: Boxes,
  },
  {
    to: '/admin/orders',
    label: 'Pedidos',
    description: 'Estados y seguimiento',
    icon: ShoppingCart,
  },
  {
    to: '/admin/returns',
    label: 'Devoluciones',
    description: 'Solicitudes abiertas',
    icon: RotateCcw,
  },
  {
    to: '/admin/coupons',
    label: 'Cupones',
    description: 'Descuentos activos',
    icon: Ticket,
  },
  {
    to: '/admin/reports',
    label: 'Reportes',
    description: 'Ventas y productos top',
    icon: BarChart3,
  },
]

const SALES_STATUS = [
  { key: 'pendientes', label: 'Pendientes', variant: 'warning' as const },
  { key: 'pagadas', label: 'Pagadas', variant: 'primary' as const },
  { key: 'enviadas', label: 'Enviadas', variant: 'olive' as const },
  { key: 'entregadas', label: 'Entregadas', variant: 'success' as const },
  { key: 'canceladas', label: 'Canceladas', variant: 'danger' as const },
  { key: 'devueltas', label: 'Devueltas', variant: 'neutral' as const },
]

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-hidden="true">
      <div className="space-y-2">
        <Skeleton variant="text" className="h-4 w-32" />
        <Skeleton variant="text" className="h-8 w-64" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-32 rounded-card" />
        ))}
      </div>
      <Skeleton className="h-40 rounded-card" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Skeleton className="h-80 rounded-card" />
        <Skeleton className="h-80 rounded-card" />
      </div>
    </div>
  )
}

export default function AdminDashboard() {
  const statsQuery = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const res = await api.get<Stats>('/admin/stats')
      return res.data
    },
  })

  const recentOrdersQuery = useQuery({
    queryKey: ['admin-orders', 'recent'],
    queryFn: async () => {
      const res = await api.get<Order[]>('/admin/orders', {
        params: { page: 1, limit: 5 },
      })
      return res.data
    },
  })

  const stats = statsQuery.data
  const recentOrders = recentOrdersQuery.data ?? []

  if (statsQuery.isLoading) {
    return <DashboardSkeleton />
  }

  if (statsQuery.isError || !stats) {
    return (
      <ErrorState
        title="No pudimos cargar el panel"
        description="Ocurrió un problema al consultar las métricas de la tienda."
        onRetry={() => statsQuery.refetch()}
      />
    )
  }

  const kpis = [
    {
      label: 'Ingresos',
      value: formatCurrency(stats.ventas.ingresos),
      helper: 'Ventas no canceladas ni devueltas',
      icon: DollarSign,
      tone: 'text-success bg-success/10',
    },
    {
      label: 'Pedidos',
      value: stats.ventas.total.toLocaleString('es-MX'),
      helper: `${stats.ventas.pendientes} pendientes de atención`,
      icon: ShoppingCart,
      tone: 'text-primary bg-primary/10',
    },
    {
      label: 'Productos activos',
      value: stats.productos.toLocaleString('es-MX'),
      helper: 'Disponibles en el catálogo',
      icon: Package,
      tone: 'text-olive bg-olive/10',
    },
    {
      label: 'Usuarios',
      value: stats.usuarios.toLocaleString('es-MX'),
      helper: 'Cuentas registradas',
      icon: Users,
      tone: 'text-ink bg-sand',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
            Administración
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
            Resumen de la tienda
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Revisa el pulso de tus ventas y accede rápido a las tareas
            principales.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            statsQuery.refetch()
            recentOrdersQuery.refetch()
          }}
          loading={statsQuery.isFetching || recentOrdersQuery.isFetching}
          leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
        >
          Actualizar
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon

          return (
            <Card key={kpi.label} className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-medium text-ink-muted">{kpi.label}</p>
                <span
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-full',
                    kpi.tone,
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="font-display text-2xl font-bold tracking-tight text-ink">
                {kpi.value}
              </p>
              <p className="text-xs text-ink-muted">{kpi.helper}</p>
            </Card>
          )
        })}
      </div>

      <Card variant="sand">
        <CardHeader className="items-start">
          <div>
            <CardTitle>Estado de los pedidos</CardTitle>
            <p className="mt-1 text-sm text-ink-muted">
              Distribución actual de todos los pedidos registrados.
            </p>
          </div>
          <Badge variant="neutral" size="sm">
            {stats.ventas.total} en total
          </Badge>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {SALES_STATUS.map((status) => {
              const value =
                stats.ventas[status.key as keyof Stats['ventas']] ?? 0

              return (
                <div
                  key={status.key}
                  className="rounded-control border border-line bg-cream px-3 py-3"
                >
                  <Badge variant={status.variant} size="sm">
                    {status.label}
                  </Badge>
                  <p className="mt-2 font-display text-xl font-bold text-ink">
                    {value.toLocaleString('es-MX')}
                  </p>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-start">
        <Card>
          <CardHeader className="items-start">
            <div>
              <CardTitle>Pedidos recientes</CardTitle>
              <p className="mt-1 text-sm text-ink-muted">
                Últimos pedidos registrados en la tienda.
              </p>
            </div>
            <Link
              to="/admin/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary-dark underline underline-offset-4 hover:text-primary dark:text-primary"
            >
              Ver todos
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>

          <CardContent>
            {recentOrdersQuery.isLoading ? (
              <div className="space-y-3" aria-hidden="true">
                {Array.from({ length: 4 }).map((_, index) => (
                  <Skeleton key={index} className="h-16 rounded-control" />
                ))}
              </div>
            ) : recentOrdersQuery.isError ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-ink">
                <span>No pudimos cargar los pedidos recientes.</span>
                <button
                  type="button"
                  onClick={() => recentOrdersQuery.refetch()}
                  className="inline-flex items-center gap-1 font-semibold text-primary-dark underline underline-offset-2 hover:text-primary dark:text-primary"
                >
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  Reintentar
                </button>
              </div>
            ) : recentOrders.length === 0 ? (
              <p className="text-sm text-ink-muted">
                Aún no hay pedidos registrados.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {recentOrders.map((order) => {
                  const status = getOrderStatus(
                    order.estado_venta?.nombre_estado,
                  )
                  const customer = order.usuario
                    ? `${order.usuario.nombre} ${order.usuario.primer_apellido}`
                    : `Usuario #${order.id_usuario}`

                  return (
                    <li
                      key={order.id_venta}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-ink">
                            {formatOrderNumber(order)}
                          </p>
                          <Badge variant={status.variant} size="sm">
                            {status.label}
                          </Badge>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-ink-muted">
                          {customer} · {formatOrderDate(order.fecha_creacion).full}
                        </p>
                      </div>

                      <span className="text-sm font-semibold text-ink tabular-nums">
                        {formatCurrency(order.total_venta)}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader className="items-start">
              <div>
                <CardTitle>Accesos rápidos</CardTitle>
                <p className="mt-1 text-sm text-ink-muted">
                  Las tareas más frecuentes del panel.
                </p>
              </div>
            </CardHeader>

            <CardContent>
              <div className="grid gap-2 sm:grid-cols-2">
                {QUICK_LINKS.map((link) => {
                  const Icon = link.icon

                  return (
                    <Link
                      key={link.to}
                      to={link.to}
                      className="group flex items-start gap-3 rounded-control border border-line bg-canvas px-3 py-3 transition-colors hover:border-primary/50 hover:bg-sand/50"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="flex items-center gap-1 text-sm font-semibold text-ink">
                          {link.label}
                          <ArrowUpRight
                            className="h-3.5 w-3.5 text-ink-muted transition-colors group-hover:text-primary"
                            aria-hidden="true"
                          />
                        </span>
                        <span className="mt-0.5 block text-xs text-ink-muted">
                          {link.description}
                        </span>
                      </span>
                    </Link>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          <Card variant="outlined">
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2">
                <LifeBuoy className="h-5 w-5 text-primary" aria-hidden="true" />
                <p className="font-display text-base font-semibold text-ink">
                  ¿Necesitas revisar el equipo?
                </p>
              </div>
              <p className="text-sm leading-relaxed text-ink-muted">
                Gestiona usuarios, roles y permisos desde un solo lugar.
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/admin/users"
                  className={cn(
                    buttonBaseClasses,
                    buttonVariantClasses.secondary,
                    'h-9 px-3 text-xs',
                  )}
                >
                  <Shield className="h-4 w-4" aria-hidden="true" />
                  Usuarios y roles
                </Link>
                <Link
                  to="/admin/promotions"
                  className={cn(
                    buttonBaseClasses,
                    buttonVariantClasses.ghost,
                    'h-9 px-3 text-xs',
                  )}
                >
                  <Percent className="h-4 w-4" aria-hidden="true" />
                  Promociones
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

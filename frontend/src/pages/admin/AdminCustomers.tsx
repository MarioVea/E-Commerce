import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import {
  CalendarDays,
  CircleDollarSign,
  ReceiptText,
  Search,
  SlidersHorizontal,
  Users,
  UserCheck,
  X,
} from 'lucide-react'
import { api } from '../../services/api'
import type { AdminCustomer, EstadoUsuario } from '../../types'
import { cn } from '../../utils/cn'
import { formatOrderDate } from '../../utils/orders'
import {
  Avatar,
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  Checkbox,
  EmptyState,
  Input,
  Select,
  Skeleton,
  formatCurrency,
} from '../../components/ui'

const EMPTY_FILTERS = {
  q: '',
  id_estado: '',
  solo_con_compras: false,
  desde: '',
  hasta: '',
}

function customerName(customer: AdminCustomer): string {
  return [
    customer.nombre,
    customer.primer_apellido,
    customer.segundo_apellido,
  ]
    .filter(Boolean)
    .join(' ')
}

function isActiveCustomer(customer: AdminCustomer): boolean {
  return (
    customer.estado_usuario?.nombre_estado_usuario.trim().toLowerCase() ===
    'activo'
  )
}

export default function AdminCustomers() {
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS })

  const estadosQuery = useQuery({
    queryKey: ['catalogs', 'estados-usuario'],
    queryFn: async () => {
      const res = await api.get<EstadoUsuario[]>(
        '/admin/catalogs/estados-usuario',
      )
      return res.data
    },
  })

  const customersQuery = useQuery({
    queryKey: ['admin-customers', filters],
    queryFn: async () => {
      const params: Record<string, string | boolean> = {}

      if (filters.q.trim()) params.q = filters.q.trim()
      if (filters.id_estado) params.id_estado = filters.id_estado
      if (filters.solo_con_compras) params.solo_con_compras = true
      if (filters.desde) params.desde = filters.desde
      if (filters.hasta) params.hasta = filters.hasta

      const res = await api.get<AdminCustomer[]>('/admin/customers', {
        params,
      })
      return res.data
    },
  })

  const customers = customersQuery.data ?? []
  const hasFilters =
    Boolean(filters.q.trim()) ||
    Boolean(filters.id_estado) ||
    filters.solo_con_compras ||
    Boolean(filters.desde) ||
    Boolean(filters.hasta)

  const conCompras = customers.filter(
    (customer) => customer.total_compras > 0,
  ).length
  const totalCompras = customers.reduce(
    (total, customer) => total + customer.total_compras,
    0,
  )
  const totalGastado = customers.reduce(
    (total, customer) => total + customer.total_gastado,
    0,
  )
  const ticketPromedio =
    totalCompras > 0 ? totalGastado / totalCompras : 0

  const summary = [
    {
      label: 'Clientes',
      value: String(customers.length),
      icon: Users,
      tone: 'text-primary bg-primary/10',
    },
    {
      label: 'Con compras',
      value: String(conCompras),
      icon: UserCheck,
      tone: 'text-success bg-success/10',
    },
    {
      label: 'Compras registradas',
      value: String(totalCompras),
      icon: ReceiptText,
      tone: 'text-olive bg-olive/10',
    },
    {
      label: 'Ticket promedio',
      value: formatCurrency(ticketPromedio),
      icon: CircleDollarSign,
      tone: 'text-warning bg-warning/10',
    },
  ]

  return (
    <section className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Administración', to: '/admin' },
          { label: 'Clientes' },
        ]}
      />

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
          Comercial
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
          Clientes
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-muted">
          Consulta los datos de contacto, el historial de compras y el valor
          generado por cada cliente.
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
                  {item.value}
                </p>
              </div>
            </Card>
          )
        })}
      </div>

      <Card>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal
              className="h-4 w-4 text-ink-muted"
              aria-hidden="true"
            />
            <p className="text-sm font-semibold text-ink">Filtros</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Input
              type="search"
              value={filters.q}
              onChange={(event) =>
                setFilters({ ...filters, q: event.target.value })
              }
              placeholder="Nombre o correo"
              aria-label="Buscar clientes"
              leftSlot={<Search className="h-4 w-4" aria-hidden="true" />}
            />

            <Select
              value={filters.id_estado}
              onChange={(event) =>
                setFilters({ ...filters, id_estado: event.target.value })
              }
              aria-label="Filtrar por estado de la cuenta"
            >
              <option value="">Todos los estados</option>
              {(estadosQuery.data ?? []).map((estado) => (
                <option
                  key={estado.id_estado_usuario}
                  value={estado.id_estado_usuario}
                >
                  {estado.nombre_estado_usuario}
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
              aria-label="Compras desde"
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
              aria-label="Compras hasta"
              leftSlot={
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
              }
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
            <Checkbox
              id="customers-with-purchases"
              checked={filters.solo_con_compras}
              onChange={(event) =>
                setFilters({
                  ...filters,
                  solo_con_compras: event.target.checked,
                })
              }
              label="Solo clientes con compras"
            />

            <div className="flex items-center gap-2">
              <p className="text-xs text-ink-muted" aria-live="polite">
                Mostrando {customers.length} clientes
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
          </div>
        </CardContent>
      </Card>

      {customersQuery.isError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
          <span>No se pudieron cargar los clientes.</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => customersQuery.refetch()}
          >
            Reintentar
          </Button>
        </div>
      )}

      {customersQuery.isLoading ? (
        <Card padding="none" className="overflow-hidden">
          <div className="space-y-3 p-4" aria-hidden="true">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-14 rounded-control" />
            ))}
          </div>
        </Card>
      ) : customers.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" aria-hidden="true" />}
          title={
            hasFilters ? 'Sin coincidencias' : 'Aún no hay clientes registrados'
          }
          description={
            hasFilters
              ? 'Ajusta los filtros o limpia la búsqueda para ver más clientes.'
              : 'Los clientes aparecerán aquí cuando creen su cuenta.'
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
            <table className="w-full min-w-[64rem] text-left text-sm">
              <thead className="border-b border-line bg-sand/60 text-xs uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Cliente</th>
                  <th className="px-4 py-3 font-semibold">Estado</th>
                  <th className="px-4 py-3 text-right font-semibold">Compras</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Total gastado
                  </th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Ticket promedio
                  </th>
                  <th className="px-4 py-3 font-semibold">Última compra</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {customers.map((customer) => {
                  const name = customerName(customer)
                  const active = isActiveCustomer(customer)
                  const ultimaCompra = customer.ultima_compra
                    ? formatOrderDate(customer.ultima_compra)
                    : null

                  return (
                    <tr
                      key={customer.id_usuario}
                      className="transition-colors hover:bg-sand/30"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={name} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink">
                              {name}
                            </p>
                            <p className="truncate text-xs text-ink-muted">
                              {customer.email ?? 'Sin correo registrado'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <Badge
                            variant={active ? 'success' : 'neutral'}
                            size="sm"
                          >
                            {customer.estado_usuario?.nombre_estado_usuario ??
                              'Sin estado'}
                          </Badge>
                          <span className="text-xs text-ink-muted">
                            Cliente #{customer.id_usuario}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <p className="font-semibold text-ink tabular-nums">
                          {customer.total_compras}
                        </p>
                        {(customer.compras_canceladas > 0 ||
                          customer.compras_devueltas > 0) && (
                          <p className="text-xs text-ink-muted">
                            {customer.compras_canceladas} canceladas ·{' '}
                            {customer.compras_devueltas} devueltas
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-display text-sm font-bold text-ink tabular-nums">
                        {formatCurrency(customer.total_gastado)}
                      </td>
                      <td className="px-4 py-3 text-right text-ink tabular-nums">
                        {formatCurrency(customer.ticket_promedio)}
                      </td>
                      <td className="px-4 py-3">
                        {ultimaCompra ? (
                          <>
                            <p className="text-ink">{ultimaCompra.date}</p>
                            <p className="text-xs text-ink-muted">
                              {ultimaCompra.time}
                            </p>
                          </>
                        ) : (
                          <span className="text-xs text-ink-muted">
                            Sin compras
                          </span>
                        )}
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

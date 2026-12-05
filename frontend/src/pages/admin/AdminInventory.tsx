import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Boxes,
  Package,
  PackageX,
  Pencil,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { api } from '../../services/api'
import type { InventoryItem, Proveedor } from '../../types'
import { cn } from '../../utils/cn'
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
  type BadgeVariant,
} from '../../components/ui'
import { buttonBaseClasses, buttonVariantClasses } from '../../components/ui/buttonStyles'

const EMPTY_FILTERS = {
  busqueda: '',
  estado: 'todos',
  proveedor: '',
}

function inventoryStatus(item: InventoryItem): {
  label: string
  variant: BadgeVariant
} {
  if (item.agotado) return { label: 'Agotado', variant: 'danger' }
  if (item.bajo_minimo) return { label: 'Bajo mínimo', variant: 'warning' }
  return { label: 'Disponible', variant: 'success' }
}

function variantLabel(item: InventoryItem): string {
  const parts = [item.color, item.talla].filter(Boolean)
  return parts.length > 0 ? parts.join(' · ') : 'Sin variante'
}

export default function AdminInventory() {
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS })

  const inventoryQuery = useQuery({
    queryKey: ['admin-inventory'],
    queryFn: async () => {
      const res = await api.get<InventoryItem[]>('/admin/inventory')
      return res.data
    },
  })

  const proveedoresQuery = useQuery({
    queryKey: ['catalogs', 'proveedores'],
    queryFn: async () => {
      const res = await api.get<Proveedor[]>('/admin/catalogs/proveedores')
      return res.data
    },
  })

  const proveedoresPorId = new Map(
    (proveedoresQuery.data ?? []).map((proveedor) => [
      proveedor.id_proveedor,
      proveedor.nombre_proveedor,
    ]),
  )

  const items = inventoryQuery.data ?? []
  const term = filters.busqueda.trim().toLowerCase()

  const filteredItems = items.filter((item) => {
    const proveedor = proveedoresPorId.get(item.id_proveedor) ?? ''
    const matchesSearch =
      !term ||
      (item.producto?.nombre_producto ?? '').toLowerCase().includes(term) ||
      (item.color ?? '').toLowerCase().includes(term) ||
      (item.talla ?? '').toLowerCase().includes(term) ||
      proveedor.toLowerCase().includes(term)

    const matchesEstado =
      filters.estado === 'todos' ||
      (filters.estado === 'disponibles' &&
        !item.agotado &&
        !item.bajo_minimo) ||
      (filters.estado === 'bajo' && item.bajo_minimo && !item.agotado) ||
      (filters.estado === 'agotados' && item.agotado)

    const matchesProveedor =
      !filters.proveedor ||
      item.id_proveedor === Number(filters.proveedor)

    return matchesSearch && matchesEstado && matchesProveedor
  })

  const hasFilters =
    Boolean(filters.busqueda) ||
    filters.estado !== 'todos' ||
    Boolean(filters.proveedor)

  const totalRegistros = items.length
  const bajoMinimo = items.filter(
    (item) => item.bajo_minimo && !item.agotado,
  ).length
  const agotados = items.filter((item) => item.agotado).length

  const summary = [
    {
      label: 'Registros',
      value: totalRegistros,
      icon: Boxes,
      tone: 'text-primary bg-primary/10',
    },
    {
      label: 'Bajo mínimo',
      value: bajoMinimo,
      icon: AlertTriangle,
      tone: 'text-warning bg-warning/10',
    },
    {
      label: 'Agotados',
      value: agotados,
      icon: PackageX,
      tone: 'text-danger bg-danger/10',
    },
  ]

  return (
    <section className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Administración', to: '/admin' },
          { label: 'Catálogo', to: '/admin/products' },
          { label: 'Inventario' },
        ]}
      />

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
          Catálogo
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
          Inventario
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-muted">
          Consulta el stock disponible de cada variante y detecta los productos
          que llegaron a su mínimo.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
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
          <div className="flex items-center gap-2">
            <SlidersHorizontal
              className="h-4 w-4 text-ink-muted"
              aria-hidden="true"
            />
            <p className="text-sm font-semibold text-ink">Filtros</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <Input
              value={filters.busqueda}
              onChange={(event) =>
                setFilters({ ...filters, busqueda: event.target.value })
              }
              placeholder="Buscar producto, color o talla"
              aria-label="Buscar en el inventario"
              leftSlot={<Search className="h-4 w-4" aria-hidden="true" />}
            />

            <Select
              value={filters.estado}
              onChange={(event) =>
                setFilters({ ...filters, estado: event.target.value })
              }
              aria-label="Filtrar por estado del stock"
            >
              <option value="todos">Todos los estados</option>
              <option value="disponibles">Disponibles</option>
              <option value="bajo">Bajo mínimo</option>
              <option value="agotados">Agotados</option>
            </Select>

            <Select
              value={filters.proveedor}
              onChange={(event) =>
                setFilters({ ...filters, proveedor: event.target.value })
              }
              aria-label="Filtrar por proveedor"
            >
              <option value="">Todos los proveedores</option>
              {(proveedoresQuery.data ?? []).map((proveedor) => (
                <option
                  key={proveedor.id_proveedor}
                  value={proveedor.id_proveedor}
                >
                  {proveedor.nombre_proveedor}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <p className="text-xs text-ink-muted" aria-live="polite">
              Mostrando {filteredItems.length} de {totalRegistros} registros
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

      {inventoryQuery.isError && (
        <p
          role="alert"
          className="rounded-control border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
        >
          No se pudo cargar el inventario. Inténtalo de nuevo.
        </p>
      )}

      {inventoryQuery.isLoading ? (
        <Card padding="none" className="overflow-hidden">
          <div className="space-y-3 p-4" aria-hidden="true">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-14 rounded-control" />
            ))}
          </div>
        </Card>
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={<Package className="h-6 w-6" aria-hidden="true" />}
          title={
            hasFilters
              ? 'Sin coincidencias'
              : 'Aún no hay inventario registrado'
          }
          description={
            hasFilters
              ? 'Ajusta los filtros o limpia la búsqueda para ver más registros.'
              : 'El inventario se genera al crear las variantes de cada producto.'
          }
          action={
            hasFilters ? (
              <Button
                variant="secondary"
                onClick={() => setFilters({ ...EMPTY_FILTERS })}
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
            <table className="w-full min-w-[52rem] text-left text-sm">
              <thead className="border-b border-line bg-sand/60 text-xs uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Producto</th>
                  <th className="px-4 py-3 font-semibold">Variante</th>
                  <th className="px-4 py-3 font-semibold">Proveedor</th>
                  <th className="px-4 py-3 text-right font-semibold">Stock</th>
                  <th className="px-4 py-3 text-right font-semibold">Mínimo</th>
                  <th className="px-4 py-3 font-semibold">Estado</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredItems.map((item) => {
                  const status = inventoryStatus(item)
                  const nombre =
                    item.producto?.nombre_producto ?? 'Producto sin nombre'

                  return (
                    <tr
                      key={item.id_inventario}
                      className="transition-colors hover:bg-sand/30"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-control border border-line bg-sand">
                            {item.producto?.imagen_url ? (
                              <img
                                src={item.producto.imagen_url}
                                alt={nombre}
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
                            <p className="truncate font-medium text-ink">
                              {nombre}
                            </p>
                            <p className="text-xs text-ink-muted">
                              {item.producto
                                ? `Producto #${item.producto.id_producto}`
                                : `Inventario #${item.id_inventario}`}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-ink">
                        {variantLabel(item)}
                      </td>
                      <td className="px-4 py-3 text-ink">
                        {proveedoresPorId.get(item.id_proveedor) ??
                          `Proveedor #${item.id_proveedor}`}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={cn(
                            'font-display text-base font-bold tabular-nums',
                            item.agotado
                              ? 'text-danger'
                              : item.bajo_minimo
                                ? 'text-warning'
                                : 'text-ink',
                          )}
                        >
                          {item.stock}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-ink-muted">
                        {item.minimo}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <Badge variant={status.variant} size="sm">
                            {status.label}
                          </Badge>
                          {!item.disponible && (
                            <span className="text-xs text-ink-muted">
                              Variante no visible
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end">
                          {item.producto ? (
                            <Link
                              to={`/admin/products/${item.producto.id_producto}/edit`}
                              className={cn(
                                buttonBaseClasses,
                                buttonVariantClasses.ghost,
                                'h-9 px-3 text-sm',
                              )}
                            >
                              <Pencil
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                              Ver producto
                            </Link>
                          ) : (
                            <span className="text-xs text-ink-muted">—</span>
                          )}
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

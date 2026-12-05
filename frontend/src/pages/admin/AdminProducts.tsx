import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Boxes,
  Eye,
  ImagePlus,
  Package,
  PackageX,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  ToggleLeft,
  ToggleRight,
  X,
} from 'lucide-react'
import { api } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import type { Color, Product, Talla, TipoProducto } from '../../types'
import { cn } from '../../utils/cn'
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  Input,
  Rating,
  Select,
  Skeleton,
  formatCurrency,
} from '../../components/ui'
import { buttonBaseClasses, buttonVariantClasses } from '../../components/ui/buttonStyles'

const EMPTY_FILTERS = {
  nombre: '',
  tipo: '',
  color: '',
  talla: '',
  estado: 'todos',
  stock: 'todos',
}

export default function AdminProducts() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const toast = useToast()
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS })
  const [error, setError] = useState('')

  const productsQuery = useQuery({
    queryKey: ['admin-products'],
    queryFn: async () => {
      const res = await api.get<Product[]>('/admin/products')
      return res.data
    },
  })

  const tiposQuery = useQuery({
    queryKey: ['catalogs', 'tipos-producto'],
    queryFn: async () => {
      const res = await api.get<TipoProducto[]>('/admin/catalogs/tipos-producto')
      return res.data
    },
  })

  const coloresQuery = useQuery({
    queryKey: ['catalogs', 'colores'],
    queryFn: async () => {
      const res = await api.get<Color[]>('/admin/catalogs/colores')
      return res.data
    },
  })

  const tallasQuery = useQuery({
    queryKey: ['catalogs', 'tallas'],
    queryFn: async () => {
      const res = await api.get<Talla[]>('/admin/catalogs/tallas')
      return res.data
    },
  })

  const filteredProducts = (productsQuery.data ?? []).filter((product) => {
    const name = filters.nombre.trim().toLowerCase()
    const matchesName =
      !name ||
      product.nombre_producto.toLowerCase().includes(name) ||
      (product.marca ?? '').toLowerCase().includes(name)
    const matchesTipo = !filters.tipo || product.tipo === filters.tipo
    const matchesColor =
      !filters.color ||
      product.variantes.some((variant) => variant.color === filters.color)
    const matchesTalla =
      !filters.talla ||
      product.variantes.some((variant) => variant.talla === filters.talla)
    const matchesEstado =
      filters.estado === 'todos' ||
      (filters.estado === 'activos' && product.activo) ||
      (filters.estado === 'inactivos' && !product.activo)
    const matchesStock =
      filters.stock === 'todos' ||
      (filters.stock === 'agotados' && product.stock <= 0) ||
      (filters.stock === 'bajo' &&
        product.stock > 0 &&
        product.stock <= 5) ||
      (filters.stock === 'disponibles' && product.stock > 5)

    return (
      matchesName &&
      matchesTipo &&
      matchesColor &&
      matchesTalla &&
      matchesEstado &&
      matchesStock
    )
  })

  const hasFilters =
    Boolean(filters.nombre) ||
    Boolean(filters.tipo) ||
    Boolean(filters.color) ||
    Boolean(filters.talla) ||
    filters.estado !== 'todos' ||
    filters.stock !== 'todos'

  const totalProducts = productsQuery.data?.length ?? 0
  const activeProducts = (productsQuery.data ?? []).filter(
    (product) => product.activo,
  ).length
  const outOfStock = (productsQuery.data ?? []).filter(
    (product) => product.stock <= 0,
  ).length

  function clearFilters() {
    setFilters({ ...EMPTY_FILTERS })
  }

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ['admin-products'] })
    queryClient.invalidateQueries({ queryKey: ['products'] })
  }

  const toggleActive = useMutation({
    mutationFn: async (product: Product) => {
      await api.put(`/admin/products/${product.id_producto}`, {
        activo: !product.activo,
      })
    },
    onSuccess: () => {
      setError('')
      invalidate()
    },
    onError: () => {
      setError('No se pudo cambiar el estado del producto.')
    },
  })

  const uploadImage = useMutation({
    mutationFn: async ({ id, file }: { id: number; file: File }) => {
      const data = new FormData()
      data.append('imagen', file)
      await api.post(`/admin/products/${id}/image`, data)
    },
    onSuccess: () => {
      setError('')
      invalidate()
      toast.success('Imagen actualizada', 'La imagen del producto se guardó.')
    },
    onError: () => {
      setError('No se pudo subir la imagen del producto.')
    },
  })

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
            Catálogo
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
            Productos
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Administra el catálogo, filtra por variantes y controla la
            visibilidad de cada producto.
          </p>
        </div>

        <Button
          onClick={() => navigate('/admin/products/new')}
          leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
        >
          Nuevo producto
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            label: 'Productos',
            value: totalProducts,
            icon: Package,
            tone: 'text-primary bg-primary/10',
          },
          {
            label: 'Activos',
            value: activeProducts,
            icon: Boxes,
            tone: 'text-success bg-success/10',
          },
          {
            label: 'Agotados',
            value: outOfStock,
            icon: PackageX,
            tone: 'text-danger bg-danger/10',
          },
        ].map((item) => {
          const Icon = item.icon
          return (
            <Card key={item.label} padding="sm" className="flex items-center gap-3">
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
              value={filters.nombre}
              onChange={(event) =>
                setFilters({ ...filters, nombre: event.target.value })
              }
              placeholder="Buscar por nombre o marca"
              aria-label="Buscar productos"
              leftSlot={<Search className="h-4 w-4" aria-hidden="true" />}
            />

            <Select
              value={filters.tipo}
              onChange={(event) =>
                setFilters({ ...filters, tipo: event.target.value })
              }
              aria-label="Filtrar por tipo de producto"
            >
              <option value="">Todos los tipos</option>
              {(tiposQuery.data ?? []).map((tipo) => (
                <option key={tipo.id_tipo} value={tipo.nombre_tipo}>
                  {tipo.nombre_tipo}
                </option>
              ))}
            </Select>

            <Select
              value={filters.color}
              onChange={(event) =>
                setFilters({ ...filters, color: event.target.value })
              }
              aria-label="Filtrar por color"
            >
              <option value="">Todos los colores</option>
              {(coloresQuery.data ?? []).map((color) => (
                <option key={color.id_color} value={color.nombre_color}>
                  {color.nombre_color}
                </option>
              ))}
            </Select>

            <Select
              value={filters.talla}
              onChange={(event) =>
                setFilters({ ...filters, talla: event.target.value })
              }
              aria-label="Filtrar por talla"
            >
              <option value="">Todas las tallas</option>
              {(tallasQuery.data ?? []).map((talla) => (
                <option key={talla.id_talla} value={talla.clave_talla}>
                  {talla.clave_talla} — {talla.nombre_talla}
                </option>
              ))}
            </Select>

            <Select
              value={filters.estado}
              onChange={(event) =>
                setFilters({ ...filters, estado: event.target.value })
              }
              aria-label="Filtrar por estado"
            >
              <option value="todos">Todos los estados</option>
              <option value="activos">Solo activos</option>
              <option value="inactivos">Solo inactivos</option>
            </Select>

            <Select
              value={filters.stock}
              onChange={(event) =>
                setFilters({ ...filters, stock: event.target.value })
              }
              aria-label="Filtrar por disponibilidad"
            >
              <option value="todos">Todo el stock</option>
              <option value="disponibles">Disponibles</option>
              <option value="bajo">Stock bajo (1–5)</option>
              <option value="agotados">Agotados</option>
            </Select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <p className="text-xs text-ink-muted" aria-live="polite">
              Mostrando {filteredProducts.length} de {totalProducts} productos
            </p>

            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                leftIcon={<X className="h-4 w-4" aria-hidden="true" />}
              >
                Limpiar filtros
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {error && (
        <p
          role="alert"
          className="rounded-control border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
        >
          {error}
        </p>
      )}

      {productsQuery.isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2" aria-hidden="true">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-36 rounded-card" />
          ))}
        </div>
      ) : productsQuery.isError ? (
        <ErrorState
          title="No pudimos cargar los productos"
          description="Revisa tu conexión e intenta de nuevo para ver el catálogo administrativo."
          onRetry={() => productsQuery.refetch()}
        />
      ) : filteredProducts.length === 0 ? (
        <EmptyState
          icon={<Package className="h-6 w-6" aria-hidden="true" />}
          title="No hay productos que coincidan"
          description={
            hasFilters
              ? 'Ajusta los filtros o limpia la búsqueda para ver más resultados.'
              : 'Agrega tu primer producto para comenzar a vender.'
          }
          action={
            hasFilters ? (
              <Button variant="secondary" onClick={clearFilters}>
                Limpiar filtros
              </Button>
            ) : (
              <Button
                onClick={() => navigate('/admin/products/new')}
                leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              >
                Nuevo producto
              </Button>
            )
          }
        />
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {filteredProducts.map((product) => {
            const stockVariant =
              product.stock <= 0
                ? 'danger'
                : product.stock <= 5
                  ? 'warning'
                  : 'success'
            const stockLabel =
              product.stock <= 0
                ? 'Agotado'
                : `${product.stock} en stock`

            return (
              <li key={product.id_producto}>
                <Card
                  className="flex h-full flex-col gap-4 sm:flex-row"
                  padding="sm"
                >
                  <div className="h-24 w-full shrink-0 overflow-hidden rounded-control border border-line bg-sand sm:h-24 sm:w-24">
                    {product.imagen_url ? (
                      <img
                        src={product.imagen_url}
                        alt={product.nombre_producto}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-ink-muted">
                        <Package className="h-8 w-8" aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
                          {product.marca ?? product.tipo ?? 'Sin marca'}
                        </p>
                        <h2 className="mt-0.5 truncate font-display text-base font-semibold text-ink">
                          {product.nombre_producto}
                        </h2>
                      </div>

                      <Badge
                        variant={product.activo ? 'success' : 'neutral'}
                        size="sm"
                      >
                        {product.activo ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                      <span>{product.tipo ?? 'Sin tipo'}</span>
                      <span className="font-semibold text-ink tabular-nums">
                        {formatCurrency(product.precio)}
                      </span>
                      <Badge variant={stockVariant} size="sm">
                        {stockLabel}
                      </Badge>
                      {product.calificacion_promedio > 0 && (
                        <Rating
                          value={product.calificacion_promedio}
                          count={product.total_resenas}
                        />
                      )}
                    </div>

                    <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          navigate(`/admin/products/${product.id_producto}/edit`)
                        }
                        leftIcon={<Pencil className="h-4 w-4" aria-hidden="true" />}
                      >
                        Editar
                      </Button>

                      <Button
                        variant={product.activo ? 'ghost' : 'secondary'}
                        size="sm"
                        onClick={() => toggleActive.mutate(product)}
                        disabled={toggleActive.isPending}
                        className={
                          product.activo
                            ? 'text-danger hover:bg-danger/10'
                            : undefined
                        }
                        leftIcon={
                          product.activo ? (
                            <ToggleLeft
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                          ) : (
                            <ToggleRight
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                          )
                        }
                      >
                        {product.activo ? 'Desactivar' : 'Activar'}
                      </Button>

                      <Link
                        to={`/product/${product.id_producto}`}
                        className={cn(
                          buttonBaseClasses,
                          buttonVariantClasses.ghost,
                          'h-9 px-3 text-sm',
                        )}
                      >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                        Ver en tienda
                      </Link>

                      <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-control px-3 text-sm font-medium text-ink-muted transition-colors hover:bg-sand/70 hover:text-ink">
                        <ImagePlus className="h-4 w-4" aria-hidden="true" />
                        Imagen
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(event) => {
                            const file = event.target.files?.[0]
                            if (file) {
                              uploadImage.mutate({
                                id: product.id_producto,
                                file,
                              })
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </Card>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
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
import type { Color, Product, Talla, TipoProducto } from '../../types'
import { cn } from '../../utils/cn'
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  Input,
  Rating,
  Select,
  Skeleton,
  formatCurrency,
} from '../../components/ui'
import { buttonBaseClasses, buttonVariantClasses } from '../../components/ui/buttonStyles'

const inputClass =
  'rounded border border-gray-300 bg-white p-3 text-gray-900 transition-colors focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-gray-400 dark:bg-[#C0BEC4] dark:text-gray-900'

export default function AdminProducts() {
  const queryClient = useQueryClient()
  const [form, setForm] = useState({
    nombre_producto: '',
    descripcion_producto: '',
    id_tipo: '',
    id_color: '',
    id_talla: '',
    precio_compra: '',
    precio_venta: '',
    stock: '',
  })
  const [filters, setFilters] = useState({
    nombre: '',
    tipo: '',
    color: '',
    talla: '',
    estado: 'todos',
    stock: 'todos',
  })
  const [imagen, setImagen] = useState<File | null>(null)
  const [editing, setEditing] = useState<Product | null>(null)
  const [error, setError] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)

  useEffect(() => {
    if (!isModalOpen) return

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') resetForm()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isModalOpen])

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

  useEffect(() => {
    setForm((current) => {
      const next = { ...current }
      if (!next.id_tipo && tiposQuery.data?.[0]) {
        next.id_tipo = String(tiposQuery.data[0].id_tipo)
      }
      if (!next.id_color && coloresQuery.data?.[0]) {
        next.id_color = String(coloresQuery.data[0].id_color)
      }
      if (!next.id_talla && tallasQuery.data?.[0]) {
        next.id_talla = String(tallasQuery.data[0].id_talla)
      }
      return next
    })
  }, [tiposQuery.data, coloresQuery.data, tallasQuery.data])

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
    setFilters({
      nombre: '',
      tipo: '',
      color: '',
      talla: '',
      estado: 'todos',
      stock: 'todos',
    })
  }

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ['admin-products'] })
    queryClient.invalidateQueries({ queryKey: ['products'] })
  }

  const createProduct = useMutation({
    mutationFn: async () => {
      const data = new FormData()
      data.append('nombre_producto', form.nombre_producto)
      data.append('descripcion_producto', form.descripcion_producto)
      data.append('id_tipo', form.id_tipo)
      data.append('id_color', form.id_color)
      data.append('id_talla', form.id_talla)
      data.append('precio_compra', form.precio_compra)
      data.append('precio_venta', form.precio_venta)
      data.append('stock', form.stock)
      if (imagen) data.append('imagen', imagen)
      await api.post('/admin/products', data)
    },
    onSuccess: () => {
      setError('')
      resetForm()
      invalidate()
    },
    onError: (err: any) => {
      setError(err.response?.data?.error ?? 'No se pudo crear el producto')
    },
  })

  const updateProduct = useMutation({
    mutationFn: async () => {
      if (!editing) return
      const variant = editing.variantes[0]
      await api.put(`/admin/products/${editing.id_producto}`, {
        nombre_producto: form.nombre_producto,
        descripcion_producto: form.descripcion_producto,
        id_tipo: Number(form.id_tipo),
        ...(variant
          ? {
              variante: {
                id_producto_color: variant.id_producto_color,
                id_color: Number(form.id_color),
                id_talla: Number(form.id_talla),
                precio_compra: Number(form.precio_compra) || 0,
                precio_venta: Number(form.precio_venta) || 0,
                stock: Number(form.stock) || 0,
              },
            }
          : {}),
      })
    },
    onSuccess: () => {
      setError('')
      resetForm()
      invalidate()
    },
    onError: (err: any) => {
      setError(err.response?.data?.error ?? 'No se pudo actualizar el producto')
    },
  })

  const toggleActive = useMutation({
    mutationFn: async (product: Product) => {
      await api.put(`/admin/products/${product.id_producto}`, {
        activo: !product.activo,
      })
    },
    onSuccess: invalidate,
  })

  const uploadImage = useMutation({
    mutationFn: async ({ id, file }: { id: number; file: File }) => {
      const data = new FormData()
      data.append('imagen', file)
      await api.post(`/admin/products/${id}/image`, data)
    },
    onSuccess: invalidate,
    onError: (err: any) => {
      setError(err.response?.data?.error ?? 'No se pudo subir la imagen')
    },
  })

  function resetForm() {
    setEditing(null)
    setImagen(null)
    setError('')
    setIsModalOpen(false)
    setForm({
      nombre_producto: '',
      descripcion_producto: '',
      id_tipo: tiposQuery.data?.[0] ? String(tiposQuery.data[0].id_tipo) : '',
      id_color: coloresQuery.data?.[0] ? String(coloresQuery.data[0].id_color) : '',
      id_talla: tallasQuery.data?.[0] ? String(tallasQuery.data[0].id_talla) : '',
      precio_compra: '',
      precio_venta: '',
      stock: '',
    })
  }

  function startEdit(product: Product) {
    const variant = product.variantes[0]
    setEditing(product)
    setImagen(null)
    setError('')
    setIsModalOpen(true)
    setForm({
      nombre_producto: product.nombre_producto,
      descripcion_producto: product.descripcion_producto ?? '',
      id_tipo: String(product.id_tipo),
      id_color: variant
        ? String(variant.id_color)
        : coloresQuery.data?.[0]
          ? String(coloresQuery.data[0].id_color)
          : '',
      id_talla: variant
        ? String(variant.id_talla)
        : tallasQuery.data?.[0]
          ? String(tallasQuery.data[0].id_talla)
          : '',
      precio_compra: variant ? String(variant.precio_compra) : '',
      precio_venta: variant ? String(variant.precio_venta) : '',
      stock: variant ? String(variant.stock) : '',
    })
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (editing) {
      updateProduct.mutate()
    } else {
      createProduct.mutate()
    }
  }

  const isSaving = createProduct.isPending || updateProduct.isPending

  const precioCompra = Number(form.precio_compra) || 0
  const precioVenta = Number(form.precio_venta) || 0
  const margenGanancia =
    precioVenta > 0 ? ((precioVenta - precioCompra) / precioVenta) * 100 : null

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
          onClick={() => {
            resetForm()
            setIsModalOpen(true)
          }}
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

      {error && !isModalOpen && (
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
                onClick={() => {
                  resetForm()
                  setIsModalOpen(true)
                }}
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
                        onClick={() => startEdit(product)}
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

      {isModalOpen && (
        <div
          role="presentation"
          onClick={resetForm}
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/70 p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-modal-title"
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-6 shadow-xl dark:bg-gray-800"
          >
            <div className="flex items-start justify-between gap-4">
              <h2 id="product-modal-title" className="text-lg font-bold">
                {editing ? 'Editar producto' : 'Nuevo producto'}
              </h2>
              <button
                type="button"
                onClick={resetForm}
                aria-label="Cerrar"
                className="text-xl leading-none text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <input
                  value={form.nombre_producto}
                  onChange={(e) => setForm({ ...form, nombre_producto: e.target.value })}
                  placeholder="Nombre del producto"
                  className={inputClass}
                  required
                />
                <select
                  value={form.id_tipo}
                  onChange={(e) => setForm({ ...form, id_tipo: e.target.value })}
                  className={inputClass}
                  required
                >
                  <option value="">Tipo de producto</option>
                  {(tiposQuery.data ?? []).map((tipo) => (
                    <option key={tipo.id_tipo} value={tipo.id_tipo}>
                      {tipo.nombre_tipo}
                    </option>
                  ))}
                </select>
                <textarea
                  value={form.descripcion_producto}
                  onChange={(e) =>
                    setForm({ ...form, descripcion_producto: e.target.value })
                  }
                  placeholder="Descripción"
                  className={`${inputClass} sm:col-span-2`}
                  rows={2}
                />

                <>
                    <select
                      value={form.id_color}
                      onChange={(e) => setForm({ ...form, id_color: e.target.value })}
                      className={inputClass}
                      required
                    >
                      <option value="">Color</option>
                      {(coloresQuery.data ?? []).map((color) => (
                        <option key={color.id_color} value={color.id_color}>
                          {color.nombre_color}
                        </option>
                      ))}
                    </select>
                    <select
                      value={form.id_talla}
                      onChange={(e) => setForm({ ...form, id_talla: e.target.value })}
                      className={inputClass}
                      required
                    >
                      <option value="">Talla</option>
                      {(tallasQuery.data ?? []).map((talla) => (
                        <option key={talla.id_talla} value={talla.id_talla}>
                          {talla.clave_talla} — {talla.nombre_talla}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={form.precio_compra}
                      onChange={(e) => setForm({ ...form, precio_compra: e.target.value })}
                      placeholder="Precio compra"
                      className={inputClass}
                    />
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={form.precio_venta}
                      onChange={(e) => setForm({ ...form, precio_venta: e.target.value })}
                      placeholder="Precio venta"
                      className={inputClass}
                      required
                    />
                    <input
                      type="number"
                      min={0}
                      value={form.stock}
                      onChange={(e) => setForm({ ...form, stock: e.target.value })}
                      placeholder="Stock inicial"
                      className={inputClass}
                    />
                    {!editing && (
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(e) => setImagen(e.target.files?.[0] ?? null)}
                        className="rounded border border-gray-300 p-2 text-gray-900 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-gray-400 dark:bg-[#C0BEC4] dark:text-gray-900"
                      />
                    )}
                    <div className="rounded border border-gray-200 bg-gray-50 p-3 text-sm dark:border-gray-600 dark:bg-gray-700/50 sm:col-span-2">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-medium text-gray-600 dark:text-gray-300">
                          Margen de ganancia
                        </span>
                        <span
                          className={`font-semibold ${
                            margenGanancia !== null && margenGanancia < 0
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-green-600 dark:text-green-400'
                          }`}
                        >
                          {margenGanancia !== null
                            ? `${margenGanancia.toFixed(2)}%`
                            : '—'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        Calculado como (precio de venta − precio de compra) / precio de
                        venta × 100.
                      </p>
                    </div>
                  </>
              </div>

              {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}

              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded border px-5 py-3 font-semibold text-gray-700 dark:text-gray-200"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {editing
                    ? isSaving
                      ? 'Guardando...'
                      : 'Guardar cambios'
                    : isSaving
                      ? 'Creando...'
                      : 'Crear producto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  )
}

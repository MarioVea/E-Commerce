import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { api } from '../../services/api'
import type { Color, Product, Talla, TipoProducto } from '../../types'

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
  const [filters, setFilters] = useState({ nombre: '', color: '', talla: '' })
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
      !name || product.nombre_producto.toLowerCase().includes(name)
    const matchesColor =
      !filters.color ||
      product.variantes.some((variant) => variant.color === filters.color)
    const matchesTalla =
      !filters.talla ||
      product.variantes.some((variant) => variant.talla === filters.talla)
    return matchesName && matchesColor && matchesTalla
  })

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
    <section>
      <h1 className="text-2xl font-bold">Administrar productos</h1>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Productos</h2>
        <button
          type="button"
          onClick={() => {
            resetForm()
            setIsModalOpen(true)
          }}
          className="rounded bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          + Nuevo producto
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <input
          value={filters.nombre}
          onChange={(e) => setFilters({ ...filters, nombre: e.target.value })}
          placeholder="Buscar por nombre"
          className={inputClass}
        />
        <select
          value={filters.color}
          onChange={(e) => setFilters({ ...filters, color: e.target.value })}
          className={inputClass}
        >
          <option value="">Todos los colores</option>
          {(coloresQuery.data ?? []).map((color) => (
            <option key={color.id_color} value={color.nombre_color}>
              {color.nombre_color}
            </option>
          ))}
        </select>
        <select
          value={filters.talla}
          onChange={(e) => setFilters({ ...filters, talla: e.target.value })}
          className={inputClass}
        >
          <option value="">Todas las tallas</option>
          {(tallasQuery.data ?? []).map((talla) => (
            <option key={talla.id_talla} value={talla.clave_talla}>
              {talla.clave_talla} — {talla.nombre_talla}
            </option>
          ))}
        </select>
      </div>

      {(filters.nombre || filters.color || filters.talla) && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setFilters({ nombre: '', color: '', talla: '' })}
            className="rounded border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            Limpiar filtros
          </button>
        </div>
      )}

      {error && !isModalOpen && (
        <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>
      )}

      <div className="mt-3 max-h-[70vh] space-y-4 overflow-y-auto pr-1 lg:max-h-[calc(100vh-20rem)]">
        {filteredProducts.map((product) => (
          <article
            key={product.id_producto}
            className="flex flex-col gap-4 rounded-lg bg-white dark:bg-gray-800 p-4 shadow sm:flex-row sm:items-center"
          >
            {product.imagen_url ? (
              <img
                src={product.imagen_url}
                alt={product.nombre_producto}
                className="h-20 w-20 rounded object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded bg-gray-100 dark:bg-gray-700 text-3xl">
                🧢
              </div>
            )}

            <div className="flex-1">
              <h2 className="font-semibold">{product.nombre_producto}</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {product.tipo ?? 'Sin tipo'} · ${product.precio.toFixed(2)} · Stock:{' '}
                {product.stock}
              </p>
              <span
                className={`mt-1 inline-block rounded px-2 py-1 text-xs ${
                  product.activo
                    ? 'bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-300'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200'
                }`}
              >
                {product.activo ? 'Activo' : 'Inactivo'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => startEdit(product)}
                className="rounded bg-purple-600 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-purple-700 hover:cursor-pointer"
              >
                Editar
              </button>
              <button
                onClick={() => toggleActive.mutate(product)}
                className={`rounded px-3 py-2 text-sm font-semibold text-white transition-colors hover:cursor-pointer ${
                  product.activo
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-green-600 hover:bg-green-700'
                }`}
              >
                {product.activo ? 'Desactivar' : 'Activar'}
              </button>
              <label className="cursor-pointer rounded bg-blue-600 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700">
                Subir imagen
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) uploadImage.mutate({ id: product.id_producto, file })
                  }}
                />
              </label>
            </div>
          </article>
        ))}

        {filteredProducts.length === 0 && !productsQuery.isLoading && (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            No hay productos que coincidan con los filtros.
          </p>
        )}
      </div>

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

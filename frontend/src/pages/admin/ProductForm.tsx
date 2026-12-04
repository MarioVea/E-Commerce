import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  Info,
  Package,
  Save,
  Tag,
} from 'lucide-react'
import { api } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import type { Color, Product, Talla, TipoProducto } from '../../types'
import { cn } from '../../utils/cn'
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  ErrorState,
  Field,
  Input,
  Select,
  Skeleton,
  Textarea,
  formatCurrency,
} from '../../components/ui'
import { buttonBaseClasses, buttonVariantClasses } from '../../components/ui/buttonStyles'

interface ProductFormState {
  nombre_producto: string
  descripcion_producto: string
  id_tipo: string
  id_color: string
  id_talla: string
  precio_compra: string
  precio_venta: string
  stock: string
  activo: boolean
}

const EMPTY_FORM: ProductFormState = {
  nombre_producto: '',
  descripcion_producto: '',
  id_tipo: '',
  id_color: '',
  id_talla: '',
  precio_compra: '',
  precio_venta: '',
  stock: '',
  activo: true,
}

type FormErrors = Partial<Record<keyof ProductFormState, string>>

function readApiError(error: unknown): string {
  const fallback = 'No pudimos guardar el producto. Intenta de nuevo.'

  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (
      error as {
        response?: { data?: { error?: string; message?: string } }
      }
    ).response
    return response?.data?.error ?? response?.data?.message ?? fallback
  }

  return fallback
}

function ProductFormSkeleton() {
  return (
    <div className="space-y-6" aria-hidden="true">
      <div className="space-y-2">
        <Skeleton variant="text" className="h-4 w-40" />
        <Skeleton variant="text" className="h-9 w-72" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Skeleton className="h-72 rounded-card" />
          <Skeleton className="h-64 rounded-card" />
        </div>
        <Skeleton className="h-80 rounded-card" />
      </div>
    </div>
  )
}

export default function ProductForm() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const isEditing = Boolean(id)
  const productId = Number(id)
  const isValidId = !isEditing || (Number.isInteger(productId) && productId > 0)

  const [form, setForm] = useState<ProductFormState>({ ...EMPTY_FORM })
  const [imagen, setImagen] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitError, setSubmitError] = useState('')

  const productQuery = useQuery({
    queryKey: ['admin-product', productId],
    enabled: isEditing && isValidId,
    queryFn: async () => {
      const res = await api.get<Product>(`/admin/products/${productId}`)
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
    if (!isEditing || !productQuery.data) return

    const product = productQuery.data
    const variant = product.variantes[0]

    setForm({
      nombre_producto: product.nombre_producto,
      descripcion_producto: product.descripcion_producto ?? '',
      id_tipo: String(product.id_tipo),
      id_color: variant ? String(variant.id_color) : '',
      id_talla: variant ? String(variant.id_talla) : '',
      precio_compra: variant ? String(variant.precio_compra) : '',
      precio_venta: variant ? String(variant.precio_venta) : '',
      stock: variant ? String(variant.stock) : '',
      activo: product.activo,
    })
  }, [isEditing, productQuery.data])

  useEffect(() => {
    if (isEditing) return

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
  }, [
    isEditing,
    tiposQuery.data,
    coloresQuery.data,
    tallasQuery.data,
  ])

  useEffect(() => {
    if (!imagen) {
      setImagePreview(null)
      return
    }

    const url = URL.createObjectURL(imagen)
    setImagePreview(url)
    return () => URL.revokeObjectURL(url)
  }, [imagen])

  const variant = productQuery.data?.variantes[0]
  const hasVariant = Boolean(variant) || !isEditing
  const previewImage = imagePreview ?? productQuery.data?.imagen_url ?? null

  const precioCompra = Number(form.precio_compra) || 0
  const precioVenta = Number(form.precio_venta) || 0
  const margenGanancia = useMemo(
    () =>
      precioVenta > 0
        ? ((precioVenta - precioCompra) / precioVenta) * 100
        : null,
    [precioCompra, precioVenta],
  )

  const selectedTipo = (tiposQuery.data ?? []).find(
    (tipo) => String(tipo.id_tipo) === form.id_tipo,
  )

  function updateField<K extends keyof ProductFormState>(
    key: K,
    value: ProductFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
    setSubmitError('')
  }

  function validate(): boolean {
    const nextErrors: FormErrors = {}

    if (form.nombre_producto.trim().length < 2) {
      nextErrors.nombre_producto = 'Escribe un nombre de al menos 2 caracteres.'
    }
    if (!form.id_tipo) {
      nextErrors.id_tipo = 'Selecciona un tipo de producto.'
    }
    if (hasVariant) {
      if (!form.id_color) nextErrors.id_color = 'Selecciona un color.'
      if (!form.id_talla) nextErrors.id_talla = 'Selecciona una talla.'
      if (!form.precio_venta || precioVenta <= 0) {
        nextErrors.precio_venta = 'Indica un precio de venta mayor a cero.'
      }
      if (precioCompra < 0) {
        nextErrors.precio_compra = 'El precio de compra no puede ser negativo.'
      }
      const stock = Number(form.stock)
      if (form.stock !== '' && (!Number.isInteger(stock) || stock < 0)) {
        nextErrors.stock = 'El stock debe ser un entero mayor o igual a cero.'
      }
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const saveProduct = useMutation({
    mutationFn: async () => {
      if (isEditing) {
        await api.put(`/admin/products/${productId}`, {
          nombre_producto: form.nombre_producto.trim(),
          descripcion_producto: form.descripcion_producto.trim(),
          id_tipo: Number(form.id_tipo),
          activo: form.activo,
          ...(variant
            ? {
                variante: {
                  id_producto_color: variant.id_producto_color,
                  id_color: Number(form.id_color),
                  id_talla: Number(form.id_talla),
                  precio_compra: precioCompra,
                  precio_venta: precioVenta,
                  stock: Number(form.stock) || 0,
                },
              }
            : {}),
        })

        if (imagen) {
          const data = new FormData()
          data.append('imagen', imagen)
          await api.post(`/admin/products/${productId}/image`, data)
        }
        return productId
      }

      const data = new FormData()
      data.append('nombre_producto', form.nombre_producto.trim())
      data.append('descripcion_producto', form.descripcion_producto.trim())
      data.append('id_tipo', form.id_tipo)
      data.append('id_color', form.id_color)
      data.append('id_talla', form.id_talla)
      data.append('precio_compra', String(precioCompra))
      data.append('precio_venta', String(precioVenta))
      data.append('stock', form.stock || '0')
      if (imagen) data.append('imagen', imagen)

      const response = await api.post<Product>('/admin/products', data)
      return response.data.id_producto
    },
    onSuccess: (savedId) => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] })
      queryClient.invalidateQueries({ queryKey: ['admin-product', savedId] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
      toast.success(
        isEditing ? 'Producto actualizado' : 'Producto creado',
        'Los cambios del catálogo se guardaron correctamente.',
      )
      navigate('/admin/products')
    },
    onError: (error: unknown) => {
      setSubmitError(readApiError(error))
    },
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitError('')
    if (!validate()) return
    saveProduct.mutate()
  }

  if (!isValidId) {
    return (
      <ErrorState
        title="Producto no encontrado"
        description="El enlace no corresponde a un producto válido."
        action={
          <Link
            to="/admin/products"
            className={cn(
              buttonBaseClasses,
              buttonVariantClasses.secondary,
              'h-10 px-4 text-sm',
            )}
          >
            Volver a productos
          </Link>
        }
      />
    )
  }

  if (isEditing && productQuery.isLoading) {
    return <ProductFormSkeleton />
  }

  if (isEditing && (productQuery.isError || !productQuery.data)) {
    return (
      <ErrorState
        title="No pudimos cargar el producto"
        description={readApiError(productQuery.error)}
        onRetry={() => productQuery.refetch()}
        action={
          <Link
            to="/admin/products"
            className={cn(
              buttonBaseClasses,
              buttonVariantClasses.secondary,
              'h-10 px-4 text-sm',
            )}
          >
            Volver a productos
          </Link>
        }
      />
    )
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Administración', to: '/admin' },
          { label: 'Productos', to: '/admin/products' },
          { label: isEditing ? 'Editar producto' : 'Nuevo producto' },
        ]}
      />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
            Catálogo
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
            {isEditing ? 'Editar producto' : 'Nuevo producto'}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {isEditing
              ? 'Actualiza la información, el precio y la variante principal del producto.'
              : 'Completa la información básica para publicar una nueva gorra en el catálogo.'}
          </p>
        </div>

        <Link
          to="/admin/products"
          className={cn(
            buttonBaseClasses,
            buttonVariantClasses.ghost,
            'h-10 px-4 text-sm',
          )}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver al listado
        </Link>
      </div>

      <form
        id="product-form"
        onSubmit={handleSubmit}
        noValidate
        className="grid gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:items-start"
      >
        <div className="space-y-6">
          <Card>
            <CardHeader className="items-start">
              <div>
                <CardTitle>Información básica</CardTitle>
                <p className="mt-1 text-sm text-ink-muted">
                  Datos visibles en la ficha del producto.
                </p>
              </div>
              <Tag className="h-5 w-5 text-primary" aria-hidden="true" />
            </CardHeader>

            <CardContent className="space-y-4">
              <Field
                label="Nombre del producto"
                htmlFor="nombre_producto"
                required
                error={errors.nombre_producto}
              >
                <Input
                  id="nombre_producto"
                  value={form.nombre_producto}
                  onChange={(event) =>
                    updateField('nombre_producto', event.target.value)
                  }
                  placeholder="Ej. Gorra urbana edición limitada"
                  error={Boolean(errors.nombre_producto)}
                  maxLength={150}
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Tipo de producto"
                  htmlFor="id_tipo"
                  required
                  error={errors.id_tipo}
                >
                  <Select
                    id="id_tipo"
                    value={form.id_tipo}
                    onChange={(event) =>
                      updateField('id_tipo', event.target.value)
                    }
                    error={Boolean(errors.id_tipo)}
                  >
                    <option value="">Selecciona un tipo</option>
                    {(tiposQuery.data ?? []).map((tipo) => (
                      <option key={tipo.id_tipo} value={tipo.id_tipo}>
                        {tipo.nombre_tipo}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field
                  label="Estado"
                  hint="Los productos inactivos no se muestran en la tienda."
                >
                  <div className="flex h-10 items-center rounded-control border border-line bg-cream px-3.5">
                    <Checkbox
                      id="activo"
                      checked={form.activo}
                      onChange={(event) =>
                        updateField('activo', event.target.checked)
                      }
                      label={form.activo ? 'Activo en la tienda' : 'Inactivo'}
                    />
                  </div>
                </Field>
              </div>

              <Field
                label="Descripción"
                htmlFor="descripcion_producto"
                hint="Máximo 2000 caracteres."
              >
                <Textarea
                  id="descripcion_producto"
                  value={form.descripcion_producto}
                  onChange={(event) =>
                    updateField('descripcion_producto', event.target.value)
                  }
                  placeholder="Describe materiales, estilo y detalles del producto."
                  rows={4}
                  maxLength={2000}
                />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="items-start">
              <div>
                <CardTitle>
                  {isEditing ? 'Variante principal' : 'Primera variante'}
                </CardTitle>
                <p className="mt-1 text-sm text-ink-muted">
                  Color, talla, precio y stock inicial del producto.
                </p>
              </div>
              <Package className="h-5 w-5 text-primary" aria-hidden="true" />
            </CardHeader>

            <CardContent className="space-y-4">
              {hasVariant ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label="Color"
                      htmlFor="id_color"
                      required
                      error={errors.id_color}
                    >
                      <Select
                        id="id_color"
                        value={form.id_color}
                        onChange={(event) =>
                          updateField('id_color', event.target.value)
                        }
                        error={Boolean(errors.id_color)}
                      >
                        <option value="">Selecciona un color</option>
                        {(coloresQuery.data ?? []).map((color) => (
                          <option key={color.id_color} value={color.id_color}>
                            {color.nombre_color}
                          </option>
                        ))}
                      </Select>
                    </Field>

                    <Field
                      label="Talla"
                      htmlFor="id_talla"
                      required
                      error={errors.id_talla}
                    >
                      <Select
                        id="id_talla"
                        value={form.id_talla}
                        onChange={(event) =>
                          updateField('id_talla', event.target.value)
                        }
                        error={Boolean(errors.id_talla)}
                      >
                        <option value="">Selecciona una talla</option>
                        {(tallasQuery.data ?? []).map((talla) => (
                          <option key={talla.id_talla} value={talla.id_talla}>
                            {talla.clave_talla} — {talla.nombre_talla}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <Field
                      label="Precio de compra"
                      htmlFor="precio_compra"
                      error={errors.precio_compra}
                    >
                      <Input
                        id="precio_compra"
                        type="number"
                        min={0}
                        step="0.01"
                        value={form.precio_compra}
                        onChange={(event) =>
                          updateField('precio_compra', event.target.value)
                        }
                        error={Boolean(errors.precio_compra)}
                        placeholder="0.00"
                      />
                    </Field>

                    <Field
                      label="Precio de venta"
                      htmlFor="precio_venta"
                      required
                      error={errors.precio_venta}
                    >
                      <Input
                        id="precio_venta"
                        type="number"
                        min={0}
                        step="0.01"
                        value={form.precio_venta}
                        onChange={(event) =>
                          updateField('precio_venta', event.target.value)
                        }
                        error={Boolean(errors.precio_venta)}
                        placeholder="0.00"
                      />
                    </Field>

                    <Field
                      label="Stock"
                      htmlFor="stock"
                      error={errors.stock}
                    >
                      <Input
                        id="stock"
                        type="number"
                        min={0}
                        step={1}
                        value={form.stock}
                        onChange={(event) =>
                          updateField('stock', event.target.value)
                        }
                        error={Boolean(errors.stock)}
                        placeholder="0"
                      />
                    </Field>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-line bg-sand/40 px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-ink">
                        Margen de ganancia
                      </p>
                      <p className="text-xs text-ink-muted">
                        (Precio de venta − precio de compra) / precio de venta.
                      </p>
                    </div>
                    <span
                      className={cn(
                        'font-display text-lg font-bold tabular-nums',
                        margenGanancia !== null && margenGanancia < 0
                          ? 'text-danger'
                          : 'text-success',
                      )}
                    >
                      {margenGanancia !== null
                        ? `${margenGanancia.toFixed(2)}%`
                        : '—'}
                    </span>
                  </div>

                  {isEditing && (
                    <p className="flex items-start gap-2 rounded-control border border-line bg-cream px-3 py-2 text-xs text-ink-muted">
                      <Info
                        className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      Esta página administra la variante principal. Las
                      variantes adicionales del producto se gestionan desde su
                      editor de variantes.
                    </p>
                  )}
                </>
              ) : (
                <p className="text-sm text-ink-muted">
                  Este producto aún no tiene variantes registradas.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <Card>
            <CardHeader className="items-start">
              <div>
                <CardTitle>Vista previa</CardTitle>
                <p className="mt-1 text-sm text-ink-muted">
                  Así se verá en el catálogo.
                </p>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="aspect-[4/3] w-full overflow-hidden rounded-control border border-line bg-sand">
                {previewImage ? (
                  <img
                    src={previewImage}
                    alt={form.nombre_producto || 'Vista previa del producto'}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-ink-muted">
                    <ImagePlus className="h-8 w-8" aria-hidden="true" />
                    <span className="text-xs">Sin imagen</span>
                  </div>
                )}
              </div>

              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-control border border-dashed border-line bg-canvas px-3 py-2.5 text-sm font-medium text-ink transition-colors hover:border-primary/60 hover:bg-sand/50">
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                {previewImage ? 'Cambiar imagen' : 'Agregar imagen'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(event) =>
                    setImagen(event.target.files?.[0] ?? null)
                  }
                />
              </label>
              <p className="text-xs text-ink-muted">
                Formatos permitidos: PNG, JPG o WEBP.
              </p>

              <div className="space-y-2 border-t border-line pt-4">
                <p className="line-clamp-2 text-sm font-semibold text-ink">
                  {form.nombre_producto || 'Nombre del producto'}
                </p>
                <p className="text-xs text-ink-muted">
                  {selectedTipo?.nombre_tipo ?? 'Sin tipo de producto'}
                </p>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-lg font-bold text-ink tabular-nums">
                    {precioVenta > 0 ? formatCurrency(precioVenta) : '—'}
                  </span>
                  <Badge variant={form.activo ? 'success' : 'neutral'} size="sm">
                    {form.activo ? 'Activo' : 'Inactivo'}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {submitError && (
            <p
              role="alert"
              className="rounded-control border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
            >
              {submitError}
            </p>
          )}

          <Card variant="sand">
            <CardContent className="space-y-3">
              <Button
                type="submit"
                fullWidth
                loading={saveProduct.isPending}
                leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}
              >
                {isEditing ? 'Guardar cambios' : 'Crear producto'}
              </Button>

              <Link
                to="/admin/products"
                className={cn(
                  buttonBaseClasses,
                  buttonVariantClasses.ghost,
                  'h-10 w-full text-sm',
                )}
              >
                Cancelar
              </Link>

              <p className="flex items-start gap-2 text-xs text-ink-muted">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-olive"
                  aria-hidden="true"
                />
                Los cambios se reflejan en la tienda al guardar.
              </p>
            </CardContent>
          </Card>
        </aside>
      </form>
    </div>
  )
}

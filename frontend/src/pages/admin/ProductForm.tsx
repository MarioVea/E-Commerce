import { useEffect, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  Info,
  Layers,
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
import {
  ProductVariantsEditor,
  type VariantDraft,
  type VariantDraftErrors,
} from '../../components/admin/ProductVariantsEditor'
import { ProductImageEditor } from '../../components/admin/ProductImageEditor'

interface ProductFormState {
  nombre_producto: string
  descripcion_producto: string
  id_tipo: string
  activo: boolean
  variantes: VariantDraft[]
}

type FormErrors = Partial<
  Record<'nombre_producto' | 'id_tipo', string>
>

let variantCounter = 0

function createVariantDraft(overrides: Partial<VariantDraft> = {}): VariantDraft {
  variantCounter += 1
  return {
    key: `variante-${variantCounter}`,
    id_color: '',
    id_talla: '',
    precio_compra: '',
    precio_venta: '',
    stock: '',
    ...overrides,
  }
}

const EMPTY_FORM: ProductFormState = {
  nombre_producto: '',
  descripcion_producto: '',
  id_tipo: '',
  activo: true,
  variantes: [],
}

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
          <Skeleton className="h-96 rounded-card" />
        </div>
        <Skeleton className="h-96 rounded-card" />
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

  const [form, setForm] = useState<ProductFormState>({
    ...EMPTY_FORM,
    variantes: [],
  })
  const [imagen, setImagen] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [removeImage, setRemoveImage] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})
  const [variantErrors, setVariantErrors] = useState<
    Record<string, VariantDraftErrors>
  >({})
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

    setForm({
      nombre_producto: product.nombre_producto,
      descripcion_producto: product.descripcion_producto ?? '',
      id_tipo: String(product.id_tipo),
      activo: product.activo,
      variantes: product.variantes.map((variant) =>
        createVariantDraft({
          id_producto_color: variant.id_producto_color,
          id_color: String(variant.id_color),
          id_talla: String(variant.id_talla),
          precio_compra: String(variant.precio_compra),
          precio_venta: String(variant.precio_venta),
          stock: String(variant.stock),
        }),
      ),
    })
  }, [isEditing, productQuery.data])

  useEffect(() => {
    if (isEditing) return

    setForm((current) => {
      const next = { ...current }

      if (!next.id_tipo && tiposQuery.data?.[0]) {
        next.id_tipo = String(tiposQuery.data[0].id_tipo)
      }

      const defaultColor = coloresQuery.data?.[0]
        ? String(coloresQuery.data[0].id_color)
        : ''
      const defaultTalla = tallasQuery.data?.[0]
        ? String(tallasQuery.data[0].id_talla)
        : ''

      if (next.variantes.length === 0) {
        next.variantes = [
          createVariantDraft({
            id_color: defaultColor,
            id_talla: defaultTalla,
          }),
        ]
      } else {
        next.variantes = next.variantes.map((variant, index) => {
          if (index !== 0) return variant
          return {
            ...variant,
            id_color: variant.id_color || defaultColor,
            id_talla: variant.id_talla || defaultTalla,
          }
        })
      }

      return next
    })
  }, [isEditing, tiposQuery.data, coloresQuery.data, tallasQuery.data])

  useEffect(() => {
    if (!imagen) {
      setImagePreview(null)
      return
    }

    const url = URL.createObjectURL(imagen)
    setImagePreview(url)
    return () => URL.revokeObjectURL(url)
  }, [imagen])

  const previewVariant = form.variantes[0]
  const precioVenta = Number(previewVariant?.precio_venta) || 0
  const selectedTipo = (tiposQuery.data ?? []).find(
    (tipo) => String(tipo.id_tipo) === form.id_tipo,
  )
  const existingImage = productQuery.data?.imagen_url ?? null
  const previewImage = removeImage
    ? null
    : imagePreview ?? existingImage

  function updateField<K extends keyof FormErrors>(
    key: K,
    value: ProductFormState['nombre_producto' | 'id_tipo'],
  ) {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
    setSubmitError('')
  }

  function updateVariant(
    key: string,
    field: Exclude<keyof VariantDraft, 'key' | 'id_producto_color'>,
    value: string,
  ) {
    setForm((current) => ({
      ...current,
      variantes: current.variantes.map((variant) =>
        variant.key === key ? { ...variant, [field]: value } : variant,
      ),
    }))
    setVariantErrors((current) => ({
      ...current,
      [key]: { ...current[key], [field]: undefined },
    }))
    setSubmitError('')
  }

  function addVariant() {
    setForm((current) => ({
      ...current,
      variantes: [...current.variantes, createVariantDraft()],
    }))
  }

  function removeVariant(key: string) {
    setForm((current) => ({
      ...current,
      variantes: current.variantes.filter((variant) => variant.key !== key),
    }))
    setVariantErrors((current) => {
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  function validate(): boolean {
    const nextErrors: FormErrors = {}
    const nextVariantErrors: Record<string, VariantDraftErrors> = {}

    if (form.nombre_producto.trim().length < 2) {
      nextErrors.nombre_producto = 'Escribe un nombre de al menos 2 caracteres.'
    }
    if (!form.id_tipo) {
      nextErrors.id_tipo = 'Selecciona un tipo de producto.'
    }

    if (!isEditing && form.variantes.length === 0) {
      setSubmitError('Agrega al menos una variante al producto.')
    }

    const combinations = new Set<string>()

    for (const variant of form.variantes) {
      const variantError: VariantDraftErrors = {}
      const combination = `${variant.id_color}-${variant.id_talla}`

      if (!variant.id_color) {
        variantError.id_color = 'Selecciona un color.'
      }
      if (!variant.id_talla) {
        variantError.id_talla = 'Selecciona una talla.'
      }
      if (variant.id_color && variant.id_talla) {
        if (combinations.has(combination)) {
          variantError.id_talla = 'Esta combinación de color y talla ya existe.'
        } else {
          combinations.add(combination)
        }
      }

      const purchase = Number(variant.precio_compra)
      const sale = Number(variant.precio_venta)
      const stock = Number(variant.stock)

      if (variant.precio_compra !== '' && (Number.isNaN(purchase) || purchase < 0)) {
        variantError.precio_compra =
          'El precio de compra no puede ser negativo.'
      }
      if (!variant.precio_venta || Number.isNaN(sale) || sale <= 0) {
        variantError.precio_venta = 'Indica un precio de venta mayor a cero.'
      }
      if (
        variant.stock !== '' &&
        (Number.isNaN(stock) || !Number.isInteger(stock) || stock < 0)
      ) {
        variantError.stock = 'El stock debe ser un entero mayor o igual a cero.'
      }

      if (Object.keys(variantError).length > 0) {
        nextVariantErrors[variant.key] = variantError
      }
    }

    setErrors(nextErrors)
    setVariantErrors(nextVariantErrors)

    return (
      Object.keys(nextErrors).length === 0 &&
      Object.keys(nextVariantErrors).length === 0
    )
  }

  function variantPayload(variant: VariantDraft) {
    return {
      id_color: Number(variant.id_color),
      id_talla: Number(variant.id_talla),
      precio_compra: Number(variant.precio_compra) || 0,
      precio_venta: Number(variant.precio_venta) || 0,
      stock: Number(variant.stock) || 0,
    }
  }

  const saveProduct = useMutation({
    mutationFn: async () => {
      if (isEditing) {
        await api.put(`/admin/products/${productId}`, {
          nombre_producto: form.nombre_producto.trim(),
          descripcion_producto: form.descripcion_producto.trim(),
          id_tipo: Number(form.id_tipo),
          activo: form.activo,
          ...(removeImage ? { imagen_url: null } : {}),
        })

        for (const variant of form.variantes) {
          if (!variant.id_producto_color) continue
          await api.put(`/admin/products/${productId}`, {
            variante: {
              id_producto_color: variant.id_producto_color,
              ...variantPayload(variant),
            },
          })
        }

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
      data.append(
        'variantes',
        JSON.stringify(form.variantes.map((variant) => variantPayload(variant))),
      )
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
        isEditing
          ? 'Se guardaron los cambios del producto y sus variantes.'
          : 'El producto y sus variantes se publicaron correctamente.',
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
              ? 'Actualiza la información, las variantes y las imágenes del producto.'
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
                  hint={
                    isEditing
                      ? 'Los productos inactivos no se muestran en la tienda.'
                      : 'El producto se publica activo al crearse.'
                  }
                >
                  <div className="flex h-10 items-center rounded-control border border-line bg-cream px-3.5">
                    <Checkbox
                      id="activo"
                      checked={form.activo}
                      disabled={!isEditing}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          activo: event.target.checked,
                        }))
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
                    setForm((current) => ({
                      ...current,
                      descripcion_producto: event.target.value,
                    }))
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
                <CardTitle>Variantes</CardTitle>
                <p className="mt-1 text-sm text-ink-muted">
                  Color, talla, precios y stock de cada combinación.
                </p>
              </div>
              <Layers className="h-5 w-5 text-primary" aria-hidden="true" />
            </CardHeader>

            <CardContent className="space-y-4">
              <ProductVariantsEditor
                variants={form.variantes}
                colors={coloresQuery.data ?? []}
                sizes={tallasQuery.data ?? []}
                errors={variantErrors}
                canAdd={!isEditing}
                canRemove={!isEditing}
                onChange={updateVariant}
                onAdd={addVariant}
                onRemove={removeVariant}
              />

              {isEditing && (
                <p className="flex items-start gap-2 rounded-control border border-line bg-cream px-3 py-2 text-xs text-ink-muted">
                  <Info
                    className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  Puedes editar precios y stock de las variantes existentes. Las
                  combinaciones nuevas se agregan al crear el producto.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <Card>
            <CardHeader className="items-start">
              <div>
                <CardTitle>Imagen principal</CardTitle>
                <p className="mt-1 text-sm text-ink-muted">
                  Portada del producto en el catálogo.
                </p>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              <ProductImageEditor
                previewUrl={previewImage}
                fileName={imagen?.name ?? null}
                canRemove={Boolean(previewImage)}
                onFileChange={(file) => {
                  setImagen(file)
                  setRemoveImage(false)
                }}
                onRemove={() => {
                  setImagen(null)
                  setRemoveImage(true)
                }}
              />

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

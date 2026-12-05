import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import {
  BadgePercent,
  Ban,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Tag,
  X,
} from 'lucide-react'
import { api } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import type { Product, PromocionAdmin } from '../../types'
import { cn } from '../../utils/cn'
import { formatOrderDate } from '../../utils/orders'
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  Checkbox,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  Select,
  Skeleton,
  Textarea,
  formatCurrency,
} from '../../components/ui'

const EMPTY_FILTERS = {
  busqueda: '',
  estado: '',
}

const EMPTY_FORM = {
  nombre: '',
  descripcion: '',
  tipo_descuento: 'porcentaje' as 'porcentaje' | 'monto_fijo',
  valor: '',
  monto_minimo: '0',
  fecha_inicio: '',
  fecha_fin: '',
  activo: true,
  productos: [] as number[],
}

function toDateKey(value?: string | null): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}

function toIsoDate(value: string): string | null {
  if (!value) return null
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

function formatDiscount(promotion: PromocionAdmin): string {
  return promotion.tipo_descuento === 'porcentaje'
    ? `${promotion.valor}%`
    : formatCurrency(promotion.valor)
}

type PromotionState = 'activo' | 'programado' | 'expirado' | 'inactivo'

function getPromotionState(promotion: PromocionAdmin): PromotionState {
  if (!promotion.activo) return 'inactivo'
  const now = Date.now()
  if (
    promotion.fecha_fin &&
    new Date(promotion.fecha_fin).getTime() < now
  ) {
    return 'expirado'
  }
  if (
    promotion.fecha_inicio &&
    new Date(promotion.fecha_inicio).getTime() > now
  ) {
    return 'programado'
  }
  return 'activo'
}

const STATE_META: Record<
  PromotionState,
  { label: string; variant: 'success' | 'warning' | 'danger' | 'neutral' }
> = {
  activo: { label: 'Activa', variant: 'success' },
  programado: { label: 'Programada', variant: 'warning' },
  expirado: { label: 'Expirada', variant: 'danger' },
  inactivo: { label: 'Inactiva', variant: 'neutral' },
}

function readApiError(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (
      error as {
        response?: { data?: { error?: string; message?: string } }
      }
    ).response
    const message = response?.data?.error ?? response?.data?.message
    if (message) return message
  }

  return fallback
}

export default function AdminPromotions() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS })
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editing, setEditing] = useState<PromocionAdmin | null>(null)
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [productSearch, setProductSearch] = useState('')
  const [error, setError] = useState('')
  const [deactivateTarget, setDeactivateTarget] =
    useState<PromocionAdmin | null>(null)

  const promotionsQuery = useQuery({
    queryKey: ['admin-promotions'],
    queryFn: async () => {
      const res = await api.get<PromocionAdmin[]>('/admin/promotions')
      return res.data
    },
  })

  const productsQuery = useQuery({
    queryKey: ['admin-products'],
    enabled: isModalOpen,
    queryFn: async () => {
      const res = await api.get<Product[]>('/admin/products')
      return res.data
    },
  })

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ['admin-promotions'] })
    queryClient.invalidateQueries({ queryKey: ['products'] })
  }

  function closeModal() {
    setEditing(null)
    setError('')
    setProductSearch('')
    setIsModalOpen(false)
    setForm({ ...EMPTY_FORM })
  }

  function openCreate() {
    setEditing(null)
    setError('')
    setProductSearch('')
    setIsModalOpen(true)
    setForm({
      ...EMPTY_FORM,
      fecha_inicio: toDateKey(new Date().toISOString()),
    })
  }

  function startEdit(promotion: PromocionAdmin) {
    setEditing(promotion)
    setError('')
    setProductSearch('')
    setIsModalOpen(true)
    setForm({
      nombre: promotion.nombre,
      descripcion: promotion.descripcion ?? '',
      tipo_descuento: promotion.tipo_descuento,
      valor: String(promotion.valor),
      monto_minimo: String(promotion.monto_minimo),
      fecha_inicio: toDateKey(promotion.fecha_inicio),
      fecha_fin: toDateKey(promotion.fecha_fin),
      activo: promotion.activo,
      productos: (promotion.productos ?? []).map(
        (product) => product.id_producto,
      ),
    })
  }

  function buildPayload() {
    return {
      nombre: form.nombre,
      descripcion: form.descripcion.trim() || null,
      tipo_descuento: form.tipo_descuento,
      valor: Number(form.valor),
      monto_minimo: Number(form.monto_minimo || 0),
      fecha_inicio: toIsoDate(form.fecha_inicio) ?? undefined,
      fecha_fin: toIsoDate(form.fecha_fin),
      activo: form.activo,
      id_productos: form.productos,
    }
  }

  const createPromotion = useMutation({
    mutationFn: async () => {
      await api.post('/admin/promotions', buildPayload())
    },
    onSuccess: () => {
      closeModal()
      invalidate()
      toast.success(
        'Promoción creada',
        'La promoción ya está disponible para los clientes.',
      )
    },
    onError: (err: unknown) => {
      setError(readApiError(err, 'No se pudo crear la promoción'))
    },
  })

  const updatePromotion = useMutation({
    mutationFn: async () => {
      if (!editing) return
      await api.put(`/admin/promotions/${editing.id_promocion}`, buildPayload())
    },
    onSuccess: () => {
      closeModal()
      invalidate()
      toast.success('Promoción actualizada', 'Los cambios se guardaron.')
    },
    onError: (err: unknown) => {
      setError(readApiError(err, 'No se pudo actualizar la promoción'))
    },
  })

  const deactivatePromotion = useMutation({
    mutationFn: async (promotion: PromocionAdmin) => {
      await api.delete(`/admin/promotions/${promotion.id_promocion}`)
    },
    onSuccess: () => {
      setDeactivateTarget(null)
      invalidate()
      toast.success(
        'Promoción desactivada',
        'La promoción ya no se aplicará en nuevas compras.',
      )
    },
    onError: (err: unknown) => {
      toast.error(
        'No se pudo desactivar',
        readApiError(err, 'Inténtalo de nuevo.'),
      )
    },
  })

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError('')
    if (editing) {
      updatePromotion.mutate()
    } else {
      createPromotion.mutate()
    }
  }

  function toggleProduct(idProducto: number, checked: boolean) {
    setForm((current) => ({
      ...current,
      productos: checked
        ? [...current.productos, idProducto]
        : current.productos.filter((id) => id !== idProducto),
    }))
  }

  const promotions = promotionsQuery.data ?? []
  const term = filters.busqueda.trim().toLowerCase()

  const filteredPromotions = promotions.filter((promotion) => {
    const matchesSearch =
      !term ||
      promotion.nombre.toLowerCase().includes(term) ||
      (promotion.descripcion ?? '').toLowerCase().includes(term)
    const matchesState =
      !filters.estado ||
      (filters.estado === 'activas'
        ? promotion.activo
        : !promotion.activo)

    return matchesSearch && matchesState
  })

  const hasFilters = Boolean(filters.busqueda.trim()) || Boolean(filters.estado)

  const activePromotions = promotions.filter((promotion) => promotion.activo)
  const livePromotions = promotions.filter(
    (promotion) => getPromotionState(promotion) === 'activo',
  ).length
  const coveredProducts = new Set(
    promotions.flatMap((promotion) =>
      (promotion.productos ?? []).map((product) => product.id_producto),
    ),
  ).size

  const summary = [
    {
      label: 'Promociones',
      value: String(promotions.length),
      icon: Tag,
      tone: 'text-primary bg-primary/10',
    },
    {
      label: 'Activas',
      value: String(activePromotions.length),
      icon: CheckCircle2,
      tone: 'text-success bg-success/10',
    },
    {
      label: 'Vigentes',
      value: String(livePromotions),
      icon: Clock3,
      tone: 'text-warning bg-warning/10',
    },
    {
      label: 'Productos cubiertos',
      value: String(coveredProducts),
      icon: Sparkles,
      tone: 'text-olive bg-olive/10',
    },
  ]

  const isSaving = createPromotion.isPending || updatePromotion.isPending

  const productTerm = productSearch.trim().toLowerCase()
  const availableProducts = (productsQuery.data ?? []).filter(
    (product) =>
      !productTerm ||
      product.nombre_producto.toLowerCase().includes(productTerm),
  )

  return (
    <section className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Administración', to: '/admin' },
          { label: 'Promociones' },
        ]}
      />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
            Marketing
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
            Promociones
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-muted">
            Configura descuentos automáticos por temporada y elige los
            productos a los que se aplican.
          </p>
        </div>

        <Button
          onClick={openCreate}
          leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
        >
          Nueva promoción
        </Button>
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

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              type="search"
              value={filters.busqueda}
              onChange={(event) =>
                setFilters({ ...filters, busqueda: event.target.value })
              }
              placeholder="Nombre o descripción"
              aria-label="Buscar promociones"
              leftSlot={<Search className="h-4 w-4" aria-hidden="true" />}
            />

            <Select
              value={filters.estado}
              onChange={(event) =>
                setFilters({ ...filters, estado: event.target.value })
              }
              aria-label="Filtrar por estado"
            >
              <option value="">Todos los estados</option>
              <option value="activas">Solo activas</option>
              <option value="inactivas">Solo inactivas</option>
            </Select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <p className="text-xs text-ink-muted" aria-live="polite">
              Mostrando {filteredPromotions.length} de {promotions.length}{' '}
              promociones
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

      {promotionsQuery.isError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
          <span>No se pudieron cargar las promociones.</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => promotionsQuery.refetch()}
          >
            Reintentar
          </Button>
        </div>
      )}

      {promotionsQuery.isLoading ? (
        <Card padding="none" className="overflow-hidden">
          <div className="space-y-3 p-4" aria-hidden="true">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-14 rounded-control" />
            ))}
          </div>
        </Card>
      ) : filteredPromotions.length === 0 ? (
        <EmptyState
          icon={<Tag className="h-6 w-6" aria-hidden="true" />}
          title={hasFilters ? 'Sin coincidencias' : 'Aún no hay promociones'}
          description={
            hasFilters
              ? 'Ajusta los filtros o limpia la búsqueda para ver más promociones.'
              : 'Crea tu primera promoción para aplicar descuentos automáticos.'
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
              <Button
                onClick={openCreate}
                leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              >
                Nueva promoción
              </Button>
            )
          }
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[62rem] text-left text-sm">
              <thead className="border-b border-line bg-sand/60 text-xs uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Promoción</th>
                  <th className="px-4 py-3 font-semibold">Descuento</th>
                  <th className="px-4 py-3 font-semibold">Productos</th>
                  <th className="px-4 py-3 text-right font-semibold">Mínimo</th>
                  <th className="px-4 py-3 font-semibold">Vigencia</th>
                  <th className="px-4 py-3 font-semibold">Estado</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredPromotions.map((promotion) => {
                  const state = getPromotionState(promotion)
                  const meta = STATE_META[state]
                  const start = formatOrderDate(promotion.fecha_inicio)
                  const end = promotion.fecha_fin
                    ? formatOrderDate(promotion.fecha_fin)
                    : null
                  const products = promotion.productos ?? []

                  return (
                    <tr
                      key={promotion.id_promocion}
                      className="transition-colors hover:bg-sand/30"
                    >
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink">
                          {promotion.nombre}
                        </p>
                        {promotion.descripcion && (
                          <p
                            className="mt-0.5 max-w-[18rem] truncate text-xs text-ink-muted"
                            title={promotion.descripcion}
                          >
                            {promotion.descripcion}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                          <BadgePercent
                            className="h-3.5 w-3.5 text-primary"
                            aria-hidden="true"
                          />
                          {formatDiscount(promotion)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {products.length === 0 ? (
                          <Badge variant="olive" size="sm">
                            Todos los productos
                          </Badge>
                        ) : (
                          <>
                            <p className="text-ink">
                              {products.length}{' '}
                              {products.length === 1 ? 'producto' : 'productos'}
                            </p>
                            <p className="max-w-[14rem] truncate text-xs text-ink-muted">
                              {products
                                .map((product) => product.nombre_producto)
                                .join(', ')}
                            </p>
                          </>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right text-ink tabular-nums">
                        {promotion.monto_minimo > 0
                          ? formatCurrency(promotion.monto_minimo)
                          : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-ink">
                          <CalendarDays
                            className="h-3.5 w-3.5 text-ink-muted"
                            aria-hidden="true"
                          />
                          {start.date}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {end ? `Hasta ${end.date}` : 'Sin fecha límite'}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={meta.variant} size="sm">
                          {meta.label}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => startEdit(promotion)}
                            leftIcon={
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            }
                          >
                            Editar
                          </Button>
                          {promotion.activo && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeactivateTarget(promotion)}
                              leftIcon={
                                <Ban className="h-4 w-4" aria-hidden="true" />
                              }
                            >
                              Desactivar
                            </Button>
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

      <Modal
        open={isModalOpen}
        onClose={() => {
          if (!isSaving) closeModal()
        }}
        title={editing ? 'Editar promoción' : 'Nueva promoción'}
        description={
          editing
            ? `Actualiza la configuración de ${editing.nombre}.`
            : 'Define el descuento, la vigencia y los productos incluidos.'
        }
        size="lg"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={closeModal}
              disabled={isSaving}
            >
              Cancelar
            </Button>
            <Button type="submit" form="promotion-form" loading={isSaving}>
              {editing ? 'Guardar cambios' : 'Crear promoción'}
            </Button>
          </>
        }
      >
        <form
          id="promotion-form"
          className="space-y-4"
          onSubmit={handleSubmit}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Nombre"
              htmlFor="promotion-name"
              required
              className="sm:col-span-2"
            >
              <Input
                id="promotion-name"
                value={form.nombre}
                onChange={(event) =>
                  setForm({ ...form, nombre: event.target.value })
                }
                placeholder="Ej. Rebajas de temporada"
                required
                minLength={2}
                maxLength={150}
              />
            </Field>

            <Field
              label="Descripción"
              htmlFor="promotion-description"
              className="sm:col-span-2"
            >
              <Textarea
                id="promotion-description"
                value={form.descripcion}
                onChange={(event) =>
                  setForm({ ...form, descripcion: event.target.value })
                }
                rows={2}
                placeholder="Detalle visible para el equipo"
              />
            </Field>

            <Field label="Estado" htmlFor="promotion-active">
              <div className="flex h-10 items-center rounded-control border border-line bg-cream px-3">
                <Checkbox
                  id="promotion-active"
                  checked={form.activo}
                  onChange={(event) =>
                    setForm({ ...form, activo: event.target.checked })
                  }
                  label="Promoción activa"
                />
              </div>
            </Field>

            <Field label="Tipo de descuento" htmlFor="promotion-type" required>
              <Select
                id="promotion-type"
                value={form.tipo_descuento}
                onChange={(event) =>
                  setForm({
                    ...form,
                    tipo_descuento: event.target.value as
                      | 'porcentaje'
                      | 'monto_fijo',
                  })
                }
                required
              >
                <option value="porcentaje">Porcentaje</option>
                <option value="monto_fijo">Monto fijo</option>
              </Select>
            </Field>

            <Field
              label={
                form.tipo_descuento === 'porcentaje'
                  ? 'Valor (%)'
                  : 'Valor (MXN)'
              }
              htmlFor="promotion-value"
              required
            >
              <Input
                id="promotion-value"
                type="number"
                inputMode="decimal"
                min={0.01}
                max={form.tipo_descuento === 'porcentaje' ? 100 : undefined}
                step={0.01}
                value={form.valor}
                onChange={(event) =>
                  setForm({ ...form, valor: event.target.value })
                }
                required
              />
            </Field>

            <Field
              label="Monto mínimo (MXN)"
              htmlFor="promotion-minimum"
              hint="Subtotal requerido para aplicar la promoción."
            >
              <Input
                id="promotion-minimum"
                type="number"
                inputMode="decimal"
                min={0}
                step={0.01}
                value={form.monto_minimo}
                onChange={(event) =>
                  setForm({ ...form, monto_minimo: event.target.value })
                }
              />
            </Field>

            <Field label="Inicio de vigencia" htmlFor="promotion-start" required>
              <Input
                id="promotion-start"
                type="date"
                value={form.fecha_inicio}
                onChange={(event) =>
                  setForm({ ...form, fecha_inicio: event.target.value })
                }
                required
              />
            </Field>

            <Field
              label="Fin de vigencia"
              htmlFor="promotion-end"
              hint="Déjalo vacío para que no expire."
            >
              <Input
                id="promotion-end"
                type="date"
                value={form.fecha_fin}
                min={form.fecha_inicio || undefined}
                onChange={(event) =>
                  setForm({ ...form, fecha_fin: event.target.value })
                }
              />
            </Field>
          </div>

          <div className="rounded-control border border-line">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3.5 py-3">
              <div>
                <p className="text-sm font-medium text-ink">
                  Productos incluidos
                </p>
                <p className="text-xs text-ink-muted">
                  {form.productos.length === 0
                    ? 'Sin selección: aplica a todos los productos.'
                    : `${form.productos.length} ${form.productos.length === 1 ? 'producto seleccionado' : 'productos seleccionados'}`}
                </p>
              </div>
              {form.productos.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  type="button"
                  onClick={() => setForm({ ...form, productos: [] })}
                >
                  Quitar selección
                </Button>
              )}
            </div>

            <div className="space-y-3 p-3.5">
              <Input
                type="search"
                value={productSearch}
                onChange={(event) => setProductSearch(event.target.value)}
                placeholder="Buscar producto"
                aria-label="Buscar productos para la promoción"
                leftSlot={<Search className="h-4 w-4" aria-hidden="true" />}
              />

              {productsQuery.isLoading ? (
                <div className="space-y-2" aria-hidden="true">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <Skeleton key={index} className="h-9 rounded-control" />
                  ))}
                </div>
              ) : availableProducts.length === 0 ? (
                <p className="px-1 py-2 text-sm text-ink-muted">
                  No se encontraron productos.
                </p>
              ) : (
                <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                  {availableProducts.map((product) => (
                    <label
                      key={product.id_producto}
                      className="flex cursor-pointer items-center gap-2.5 rounded-control border border-line bg-cream px-3 py-2 text-sm text-ink transition-colors hover:bg-sand/40"
                    >
                      <Checkbox
                        checked={form.productos.includes(product.id_producto)}
                        onChange={(event) =>
                          toggleProduct(
                            product.id_producto,
                            event.target.checked,
                          )
                        }
                        aria-label={`Incluir ${product.nombre_producto}`}
                      />
                      <span className="min-w-0 flex-1 truncate">
                        {product.nombre_producto}
                      </span>
                      <span className="shrink-0 text-xs text-ink-muted tabular-nums">
                        {formatCurrency(product.precio)}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-control border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
            >
              {error}
            </p>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={deactivateTarget !== null}
        onClose={() => {
          if (!deactivatePromotion.isPending) setDeactivateTarget(null)
        }}
        onConfirm={() => {
          if (deactivateTarget) deactivatePromotion.mutate(deactivateTarget)
        }}
        title="Desactivar promoción"
        message={
          deactivateTarget
            ? `La promoción ${deactivateTarget.nombre} dejará de aplicarse en nuevas compras. Esta acción no se puede deshacer.`
            : ''
        }
        confirmLabel="Desactivar"
        loading={deactivatePromotion.isPending}
      />
    </section>
  )
}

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
  Shapes,
  SlidersHorizontal,
  Ticket,
  TicketPercent,
  X,
} from 'lucide-react'
import { api } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import type { CuponAdmin, Product, TipoProducto } from '../../types'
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

type CouponScope = 'todos' | 'producto' | 'categoria'

const EMPTY_FILTERS = {
  busqueda: '',
  estado: '',
}

const EMPTY_FORM = {
  codigo: '',
  descripcion: '',
  tipo_descuento: 'porcentaje' as 'porcentaje' | 'monto_fijo',
  valor: '',
  monto_minimo: '0',
  fecha_inicio: '',
  fecha_fin: '',
  usos_maximos: '',
  activo: true,
  alcance: 'todos' as CouponScope,
  id_producto: '',
  id_tipo: '',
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

function formatDiscount(coupon: CuponAdmin): string {
  return coupon.tipo_descuento === 'porcentaje'
    ? `${coupon.valor}%`
    : formatCurrency(coupon.valor)
}

function couponScope(coupon: CuponAdmin): string {
  if (coupon.producto) return coupon.producto.nombre_producto
  if (coupon.tipo_producto) return coupon.tipo_producto.nombre_tipo
  return 'Todos los productos'
}

type CouponState = 'activo' | 'programado' | 'expirado' | 'inactivo'

function getCouponState(coupon: CuponAdmin): CouponState {
  if (!coupon.activo) return 'inactivo'
  const now = Date.now()
  if (coupon.fecha_fin && new Date(coupon.fecha_fin).getTime() < now) {
    return 'expirado'
  }
  if (coupon.fecha_inicio && new Date(coupon.fecha_inicio).getTime() > now) {
    return 'programado'
  }
  return 'activo'
}

const STATE_META: Record<
  CouponState,
  { label: string; variant: 'success' | 'warning' | 'danger' | 'neutral' }
> = {
  activo: { label: 'Activo', variant: 'success' },
  programado: { label: 'Programado', variant: 'warning' },
  expirado: { label: 'Expirado', variant: 'danger' },
  inactivo: { label: 'Inactivo', variant: 'neutral' },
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

export default function AdminCoupons() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS })
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editing, setEditing] = useState<CuponAdmin | null>(null)
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [error, setError] = useState('')
  const [deactivateTarget, setDeactivateTarget] =
    useState<CuponAdmin | null>(null)

  const couponsQuery = useQuery({
    queryKey: ['admin-coupons'],
    queryFn: async () => {
      const res = await api.get<CuponAdmin[]>('/admin/coupons')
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

  const typesQuery = useQuery({
    queryKey: ['catalogs', 'tipos-producto'],
    enabled: isModalOpen,
    queryFn: async () => {
      const res = await api.get<TipoProducto[]>('/admin/catalogs/tipos-producto')
      return res.data
    },
  })

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ['admin-coupons'] })
  }

  function closeModal() {
    setEditing(null)
    setError('')
    setIsModalOpen(false)
    setForm({ ...EMPTY_FORM })
  }

  function openCreate() {
    setEditing(null)
    setError('')
    setIsModalOpen(true)
    setForm({
      ...EMPTY_FORM,
      fecha_inicio: toDateKey(new Date().toISOString()),
    })
  }

  function startEdit(coupon: CuponAdmin) {
    setEditing(coupon)
    setError('')
    setIsModalOpen(true)
    setForm({
      codigo: coupon.codigo,
      descripcion: coupon.descripcion ?? '',
      tipo_descuento: coupon.tipo_descuento,
      valor: String(coupon.valor),
      monto_minimo: String(coupon.monto_minimo),
      fecha_inicio: toDateKey(coupon.fecha_inicio),
      fecha_fin: toDateKey(coupon.fecha_fin),
      usos_maximos:
        coupon.usos_maximos === null ? '' : String(coupon.usos_maximos),
      activo: coupon.activo,
      alcance: coupon.id_tipo
        ? 'categoria'
        : coupon.id_producto
          ? 'producto'
          : 'todos',
      id_producto: coupon.id_producto ? String(coupon.id_producto) : '',
      id_tipo: coupon.id_tipo ? String(coupon.id_tipo) : '',
    })
  }

  function buildPayload() {
    return {
      codigo: form.codigo,
      descripcion: form.descripcion.trim() || null,
      tipo_descuento: form.tipo_descuento,
      valor: Number(form.valor),
      monto_minimo: Number(form.monto_minimo || 0),
      fecha_inicio: toIsoDate(form.fecha_inicio) ?? undefined,
      fecha_fin: toIsoDate(form.fecha_fin),
      usos_maximos: form.usos_maximos ? Number(form.usos_maximos) : null,
      activo: form.activo,
      id_producto:
        form.alcance === 'producto' ? Number(form.id_producto) : null,
      id_tipo: form.alcance === 'categoria' ? Number(form.id_tipo) : null,
    }
  }

  const createCoupon = useMutation({
    mutationFn: async () => {
      await api.post('/admin/coupons', buildPayload())
    },
    onSuccess: () => {
      closeModal()
      invalidate()
      toast.success('Cupón creado', 'El cupón ya está disponible para usarse.')
    },
    onError: (err: unknown) => {
      setError(readApiError(err, 'No se pudo crear el cupón'))
    },
  })

  const updateCoupon = useMutation({
    mutationFn: async () => {
      if (!editing) return
      await api.put(`/admin/coupons/${editing.id_cupon}`, buildPayload())
    },
    onSuccess: () => {
      closeModal()
      invalidate()
      toast.success('Cupón actualizado', 'Los cambios se guardaron.')
    },
    onError: (err: unknown) => {
      setError(readApiError(err, 'No se pudo actualizar el cupón'))
    },
  })

  const deactivateCoupon = useMutation({
    mutationFn: async (coupon: CuponAdmin) => {
      await api.delete(`/admin/coupons/${coupon.id_cupon}`)
    },
    onSuccess: () => {
      setDeactivateTarget(null)
      invalidate()
      toast.success('Cupón desactivado', 'El cupón ya no puede utilizarse.')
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
      updateCoupon.mutate()
    } else {
      createCoupon.mutate()
    }
  }

  const coupons = couponsQuery.data ?? []
  const term = filters.busqueda.trim().toLowerCase()

  const filteredCoupons = coupons.filter((coupon) => {
    const matchesSearch =
      !term ||
      coupon.codigo.toLowerCase().includes(term) ||
      (coupon.descripcion ?? '').toLowerCase().includes(term)
    const matchesState =
      !filters.estado ||
      (filters.estado === 'activos'
        ? coupon.activo
        : !coupon.activo)

    return matchesSearch && matchesState
  })

  const hasFilters = Boolean(filters.busqueda.trim()) || Boolean(filters.estado)

  const activeCoupons = coupons.filter((coupon) => coupon.activo).length
  const liveCoupons = coupons.filter(
    (coupon) => getCouponState(coupon) === 'activo',
  ).length
  const totalUses = coupons.reduce(
    (total, coupon) => total + coupon.usos_actuales,
    0,
  )

  const summary = [
    {
      label: 'Cupones',
      value: String(coupons.length),
      icon: Ticket,
      tone: 'text-primary bg-primary/10',
    },
    {
      label: 'Activos',
      value: String(activeCoupons),
      icon: CheckCircle2,
      tone: 'text-success bg-success/10',
    },
    {
      label: 'Vigentes',
      value: String(liveCoupons),
      icon: Clock3,
      tone: 'text-warning bg-warning/10',
    },
    {
      label: 'Usos registrados',
      value: String(totalUses),
      icon: TicketPercent,
      tone: 'text-olive bg-olive/10',
    },
  ]

  const isSaving = createCoupon.isPending || updateCoupon.isPending
  const scope = form.alcance

  return (
    <section className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Administración', to: '/admin' },
          { label: 'Cupones' },
        ]}
      />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
            Marketing
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
            Cupones
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-muted">
            Crea códigos de descuento, define su vigencia y controla cuántas
            veces pueden utilizarse.
          </p>
        </div>

        <Button
          onClick={openCreate}
          leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
        >
          Nuevo cupón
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
              placeholder="Código o descripción"
              aria-label="Buscar cupones"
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
              <option value="activos">Solo activos</option>
              <option value="inactivos">Solo inactivos</option>
            </Select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <p className="text-xs text-ink-muted" aria-live="polite">
              Mostrando {filteredCoupons.length} de {coupons.length} cupones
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

      {couponsQuery.isError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
          <span>No se pudieron cargar los cupones.</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => couponsQuery.refetch()}
          >
            Reintentar
          </Button>
        </div>
      )}

      {couponsQuery.isLoading ? (
        <Card padding="none" className="overflow-hidden">
          <div className="space-y-3 p-4" aria-hidden="true">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-14 rounded-control" />
            ))}
          </div>
        </Card>
      ) : filteredCoupons.length === 0 ? (
        <EmptyState
          icon={<Ticket className="h-6 w-6" aria-hidden="true" />}
          title={hasFilters ? 'Sin coincidencias' : 'Aún no hay cupones'}
          description={
            hasFilters
              ? 'Ajusta los filtros o limpia la búsqueda para ver más cupones.'
              : 'Crea tu primer cupón para ofrecer descuentos a tus clientes.'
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
                Nuevo cupón
              </Button>
            )
          }
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[64rem] text-left text-sm">
              <thead className="border-b border-line bg-sand/60 text-xs uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Código</th>
                  <th className="px-4 py-3 font-semibold">Descuento</th>
                  <th className="px-4 py-3 font-semibold">Alcance</th>
                  <th className="px-4 py-3 text-right font-semibold">Mínimo</th>
                  <th className="px-4 py-3 font-semibold">Vigencia</th>
                  <th className="px-4 py-3 text-right font-semibold">Usos</th>
                  <th className="px-4 py-3 font-semibold">Estado</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredCoupons.map((coupon) => {
                  const state = getCouponState(coupon)
                  const meta = STATE_META[state]
                  const start = formatOrderDate(coupon.fecha_inicio)
                  const end = coupon.fecha_fin
                    ? formatOrderDate(coupon.fecha_fin)
                    : null

                  return (
                    <tr
                      key={coupon.id_cupon}
                      className="transition-colors hover:bg-sand/30"
                    >
                      <td className="px-4 py-3">
                        <p className="font-display text-sm font-bold tracking-wide text-ink">
                          {coupon.codigo}
                        </p>
                        {coupon.descripcion && (
                          <p
                            className="mt-0.5 max-w-[16rem] truncate text-xs text-ink-muted"
                            title={coupon.descripcion}
                          >
                            {coupon.descripcion}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                          <BadgePercent
                            className="h-3.5 w-3.5 text-primary"
                            aria-hidden="true"
                          />
                          {formatDiscount(coupon)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-1.5 text-ink-muted">
                          <Shapes
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="max-w-[14rem] truncate">
                            {couponScope(coupon)}
                          </span>
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-ink tabular-nums">
                        {coupon.monto_minimo > 0
                          ? formatCurrency(coupon.monto_minimo)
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
                      <td className="px-4 py-3 text-right">
                        <p className="font-semibold text-ink tabular-nums">
                          {coupon.usos_actuales}
                          {coupon.usos_maximos !== null
                            ? ` / ${coupon.usos_maximos}`
                            : ''}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {coupon.usos_maximos === null
                            ? 'Ilimitados'
                            : 'Límite definido'}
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
                            onClick={() => startEdit(coupon)}
                            leftIcon={
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            }
                          >
                            Editar
                          </Button>
                          {coupon.activo && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeactivateTarget(coupon)}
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
        title={editing ? 'Editar cupón' : 'Nuevo cupón'}
        description={
          editing
            ? `Actualiza la configuración de ${editing.codigo}.`
            : 'Define el código, el descuento y las condiciones del cupón.'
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
            <Button type="submit" form="coupon-form" loading={isSaving}>
              {editing ? 'Guardar cambios' : 'Crear cupón'}
            </Button>
          </>
        }
      >
        <form id="coupon-form" className="space-y-4" onSubmit={handleSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Código"
              htmlFor="coupon-code"
              required
              hint="El código se guarda en mayúsculas."
            >
              <Input
                id="coupon-code"
                value={form.codigo}
                onChange={(event) =>
                  setForm({ ...form, codigo: event.target.value.toUpperCase() })
                }
                placeholder="Ej. BIENVENIDA10"
                required
                minLength={2}
                maxLength={50}
              />
            </Field>

            <Field label="Estado" htmlFor="coupon-active">
              <div className="flex h-10 items-center rounded-control border border-line bg-cream px-3">
                <Checkbox
                  id="coupon-active"
                  checked={form.activo}
                  onChange={(event) =>
                    setForm({ ...form, activo: event.target.checked })
                  }
                  label="Cupón activo"
                />
              </div>
            </Field>

            <Field
              label="Descripción"
              htmlFor="coupon-description"
              className="sm:col-span-2"
            >
              <Textarea
                id="coupon-description"
                value={form.descripcion}
                onChange={(event) =>
                  setForm({ ...form, descripcion: event.target.value })
                }
                rows={2}
                placeholder="Detalle visible para el equipo"
              />
            </Field>

            <Field label="Tipo de descuento" htmlFor="coupon-type" required>
              <Select
                id="coupon-type"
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
              htmlFor="coupon-value"
              required
              hint={
                form.tipo_descuento === 'porcentaje'
                  ? 'Entre 1 y 100.'
                  : 'Monto a descontar.'
              }
            >
              <Input
                id="coupon-value"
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
              htmlFor="coupon-minimum"
              hint="Subtotal requerido para aplicar el cupón."
            >
              <Input
                id="coupon-minimum"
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

            <Field
              label="Usos máximos"
              htmlFor="coupon-max-uses"
              hint="Déjalo vacío para usos ilimitados."
            >
              <Input
                id="coupon-max-uses"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={form.usos_maximos}
                onChange={(event) =>
                  setForm({ ...form, usos_maximos: event.target.value })
                }
              />
            </Field>

            <Field label="Inicio de vigencia" htmlFor="coupon-start" required>
              <Input
                id="coupon-start"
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
              htmlFor="coupon-end"
              hint="Déjalo vacío para que no expire."
            >
              <Input
                id="coupon-end"
                type="date"
                value={form.fecha_fin}
                min={form.fecha_inicio || undefined}
                onChange={(event) =>
                  setForm({ ...form, fecha_fin: event.target.value })
                }
              />
            </Field>

            <Field
              label="Aplica a"
              htmlFor="coupon-scope"
              className="sm:col-span-2"
            >
              <Select
                id="coupon-scope"
                value={form.alcance}
                onChange={(event) =>
                  setForm({
                    ...form,
                    alcance: event.target.value as CouponScope,
                    id_producto: '',
                    id_tipo: '',
                  })
                }
              >
                <option value="todos">Todos los productos</option>
                <option value="producto">Un producto específico</option>
                <option value="categoria">Una categoría</option>
              </Select>
            </Field>

            {scope === 'producto' && (
              <Field
                label="Producto"
                htmlFor="coupon-product"
                required
                className="sm:col-span-2"
              >
                <Select
                  id="coupon-product"
                  value={form.id_producto}
                  onChange={(event) =>
                    setForm({ ...form, id_producto: event.target.value })
                  }
                  required
                >
                  <option value="">Selecciona un producto</option>
                  {(productsQuery.data ?? []).map((product) => (
                    <option
                      key={product.id_producto}
                      value={product.id_producto}
                    >
                      {product.nombre_producto}
                    </option>
                  ))}
                </Select>
              </Field>
            )}

            {scope === 'categoria' && (
              <Field
                label="Categoría"
                htmlFor="coupon-category"
                required
                className="sm:col-span-2"
              >
                <Select
                  id="coupon-category"
                  value={form.id_tipo}
                  onChange={(event) =>
                    setForm({ ...form, id_tipo: event.target.value })
                  }
                  required
                >
                  <option value="">Selecciona una categoría</option>
                  {(typesQuery.data ?? []).map((type) => (
                    <option key={type.id_tipo} value={type.id_tipo}>
                      {type.nombre_tipo}
                    </option>
                  ))}
                </Select>
              </Field>
            )}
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
          if (!deactivateCoupon.isPending) setDeactivateTarget(null)
        }}
        onConfirm={() => {
          if (deactivateTarget) deactivateCoupon.mutate(deactivateTarget)
        }}
        title="Desactivar cupón"
        message={
          deactivateTarget
            ? `El cupón ${deactivateTarget.codigo} dejará de aceptarse en nuevas compras. Esta acción no se puede deshacer.`
            : ''
        }
        confirmLabel="Desactivar"
        loading={deactivateCoupon.isPending}
      />
    </section>
  )
}

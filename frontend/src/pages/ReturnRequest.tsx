import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Minus,
  Package,
  Plus,
  RotateCcw,
  Send,
} from 'lucide-react'
import { api } from '../services/api'
import { useToast } from '../context/ToastContext'
import { useOrderDetail } from '../hooks/useOrderDetail'
import type {
  OrderDetail as OrderLine,
  ReturnRequest as ReturnRequestModel,
} from '../types'
import { cn } from '../utils/cn'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  ErrorState,
  Field,
  Select,
  Skeleton,
  Textarea,
  formatCurrency,
} from '../components/ui'
import { buttonBaseClasses, buttonVariantClasses } from '../components/ui/buttonStyles'
import { formatOrderNumber } from '../utils/orders'
import { getReturnStatus, isActiveReturn } from '../utils/returns'

const RETURN_REASONS = [
  'No me queda la talla',
  'El producto llegó dañado',
  'El producto no corresponde al pedido',
  'No era lo que esperaba',
  'El producto tiene un defecto',
  'Otro motivo',
]

interface FormErrors {
  motivo?: string
  descripcion?: string
  items?: string
}

function readApiFailure(error: unknown): {
  message: string
  status?: number
} {
  const fallback = 'No pudimos crear la solicitud de devolución.'

  if (typeof error !== 'object' || error === null || !('response' in error)) {
    return { message: fallback }
  }

  const response = (
    error as {
      response?: {
        status?: number
        data?: { error?: string; message?: string }
      }
    }
  ).response

  return {
    message: response?.data?.error ?? response?.data?.message ?? fallback,
    status: response?.status,
  }
}

function QuantitySelector({
  value,
  max,
  onChange,
}: {
  value: number
  max: number
  onChange: (value: number) => void
}) {
  return (
    <div className="inline-flex items-center rounded-control border border-line bg-cream">
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value <= 1}
        aria-label="Disminuir cantidad"
        className="flex h-9 w-9 items-center justify-center rounded-l-control text-ink-muted transition-colors hover:bg-sand hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Minus className="h-4 w-4" aria-hidden="true" />
      </button>
      <span
        className="min-w-9 text-center text-sm font-semibold text-ink tabular-nums"
        aria-live="polite"
      >
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label="Aumentar cantidad"
        className="flex h-9 w-9 items-center justify-center rounded-r-control text-ink-muted transition-colors hover:bg-sand hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  )
}

function ReturnRequestSkeleton() {
  return (
    <div className="space-y-6" aria-hidden="true">
      <div className="space-y-3">
        <Skeleton variant="text" className="h-4 w-32" />
        <Skeleton variant="text" className="h-9 w-72" />
        <Skeleton variant="text" className="w-56" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Skeleton className="h-[28rem] rounded-card" />
        <div className="space-y-6">
          <Skeleton className="h-64 rounded-card" />
          <Skeleton className="h-56 rounded-card" />
        </div>
      </div>
    </div>
  )
}

export default function ReturnRequestPage() {
  const { id } = useParams<{ id: string }>()
  const orderId = Number(id)
  const isValidId = Number.isInteger(orderId) && orderId > 0
  const toast = useToast()
  const queryClient = useQueryClient()

  const orderQuery = useOrderDetail(orderId, isValidId)
  const returnsQuery = useQuery({
    queryKey: ['returns'],
    queryFn: async () => {
      const response = await api.get<ReturnRequestModel[]>('/account/returns')
      return response.data
    },
  })

  const [selected, setSelected] = useState<Record<number, number>>({})
  const [motivo, setMotivo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [generalError, setGeneralError] = useState('')
  const [createdRequest, setCreatedRequest] =
    useState<ReturnRequestModel | null>(null)

  const createReturn = useMutation({
    mutationFn: async (payload: {
      motivo: string
      descripcion: string | null
      items: Array<{ id_venta_detalle: number; cantidad: number }>
    }) => {
      const response = await api.post<{
        message: string
        solicitud: ReturnRequestModel
      }>(`/orders/${orderId}/returns`, payload)
      return response.data.solicitud
    },
    onSuccess: (request) => {
      setCreatedRequest(request)
      setGeneralError('')
      queryClient.invalidateQueries({ queryKey: ['returns'] })
      queryClient.invalidateQueries({ queryKey: ['order', orderId] })
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      toast.success(
        'Solicitud enviada',
        'Revisaremos tu devolución y te avisaremos cuando haya una respuesta.',
      )
    },
    onError: (error: unknown) => {
      setGeneralError(readApiFailure(error).message)
    },
  })

  if (!isValidId) {
    return (
      <ErrorState
        title="Pedido no encontrado"
        description="El enlace no corresponde a un pedido válido."
        action={
          <Link
            to="/account/orders"
            className={cn(
              buttonBaseClasses,
              buttonVariantClasses.primary,
              'h-10 px-4 text-sm',
            )}
          >
            Volver a mis pedidos
          </Link>
        }
      />
    )
  }

  if (orderQuery.isLoading) {
    return <ReturnRequestSkeleton />
  }

  if (orderQuery.isError || !orderQuery.data) {
    const failure = readApiFailure(orderQuery.error)
    const notFound = failure.status === 404 || failure.status === 403

    return (
      <ErrorState
        title={
          notFound ? 'Pedido no encontrado' : 'No pudimos cargar el pedido'
        }
        description={
          notFound
            ? 'El pedido no existe o no pertenece a tu cuenta.'
            : failure.message
        }
        onRetry={notFound ? undefined : () => orderQuery.refetch()}
        action={
          <Link
            to="/account/orders"
            className={cn(
              buttonBaseClasses,
              buttonVariantClasses.secondary,
              'h-10 px-4 text-sm',
            )}
          >
            Volver a mis pedidos
          </Link>
        }
      />
    )
  }

  const order = orderQuery.data.order
  const details = order.venta_detalle ?? []
  const statusName = order.estado_venta?.nombre_estado ?? null

  const activeReturn = returnsQuery.data?.find(
    (request) =>
      request.id_venta === orderId && isActiveReturn(request.estado),
  )

  if (createdRequest) {
    const createdStatus = getReturnStatus(createdRequest.estado)

    return (
      <div className="space-y-6">
        <Link
          to={`/account/orders/${order.id_venta}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver al pedido
        </Link>

        <Card className="mx-auto max-w-2xl">
          <CardContent className="py-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success/15 text-success">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-bold text-ink">
              Solicitud enviada
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-ink-muted">
              Recibimos tu solicitud de devolución para el pedido{' '}
              <span className="font-medium text-ink">
                {formatOrderNumber(order)}
              </span>
              . Nuestro equipo la revisará y te avisaremos cuando haya una
              respuesta.
            </p>

            <dl className="mx-auto mt-6 grid max-w-md gap-3 rounded-card border border-line bg-sand/40 p-4 text-left text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-ink-muted">Folio de la solicitud</dt>
                <dd className="font-semibold text-ink">
                  #{createdRequest.id_solicitud}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-ink-muted">Estado</dt>
                <dd>
                  <Badge variant={createdStatus.variant}>
                    {createdStatus.label}
                  </Badge>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-ink-muted">Monto solicitado</dt>
                <dd className="font-semibold text-ink">
                  {formatCurrency(createdRequest.monto_solicitado)}
                </dd>
              </div>
            </dl>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/account/returns"
                className={cn(
                  buttonBaseClasses,
                  buttonVariantClasses.primary,
                  'h-10 px-4 text-sm',
                )}
              >
                Ver mis devoluciones
              </Link>
              <Link
                to={`/account/orders/${order.id_venta}`}
                className={cn(
                  buttonBaseClasses,
                  buttonVariantClasses.secondary,
                  'h-10 px-4 text-sm',
                )}
              >
                Volver al pedido
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (activeReturn) {
    const activeStatus = getReturnStatus(activeReturn.estado)

    return (
      <div className="space-y-6">
        <Link
          to={`/account/orders/${order.id_venta}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver al pedido
        </Link>

        <Card variant="sand" className="mx-auto max-w-2xl">
          <CardContent className="py-4">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-warning/15 text-warning">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-ink">
                  Ya tienes una solicitud activa
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                  No puedes crear otra solicitud para el pedido{' '}
                  <span className="font-medium text-ink">
                    {formatOrderNumber(order)}
                  </span>{' '}
                  mientras la anterior siga en revisión.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Badge variant={activeStatus.variant}>
                    {activeStatus.label}
                  </Badge>
                  <span className="text-xs text-ink-muted">
                    Folio #{activeReturn.id_solicitud}
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap gap-3">
                  <Link
                    to="/account/returns"
                    className={cn(
                      buttonBaseClasses,
                      buttonVariantClasses.primary,
                      'h-10 px-4 text-sm',
                    )}
                  >
                    Ver mis devoluciones
                  </Link>
                  <Link
                    to={`/account/orders/${order.id_venta}`}
                    className={cn(
                      buttonBaseClasses,
                      buttonVariantClasses.secondary,
                      'h-10 px-4 text-sm',
                    )}
                  >
                    Volver al pedido
                  </Link>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (statusName !== 'Entregada') {
    return (
      <ErrorState
        title="Este pedido no puede devolverse"
        description="Solo los pedidos entregados pueden tener una solicitud de devolución."
        action={
          <Link
            to={`/account/orders/${order.id_venta}`}
            className={cn(
              buttonBaseClasses,
              buttonVariantClasses.secondary,
              'h-10 px-4 text-sm',
            )}
          >
            Volver al pedido
          </Link>
        }
      />
    )
  }

  if (details.length === 0) {
    return (
      <ErrorState
        title="No hay productos para devolver"
        description="Este pedido no tiene productos registrados en su detalle."
        action={
          <Link
            to={`/account/orders/${order.id_venta}`}
            className={cn(
              buttonBaseClasses,
              buttonVariantClasses.secondary,
              'h-10 px-4 text-sm',
            )}
          >
            Volver al pedido
          </Link>
        }
      />
    )
  }

  const selectedItems = Object.entries(selected).map(
    ([idVentaDetalle, cantidad]) => ({
      id_venta_detalle: Number(idVentaDetalle),
      cantidad,
    }),
  )
  const selectedUnits = selectedItems.reduce(
    (sum, item) => sum + item.cantidad,
    0,
  )
  const selectedSubtotal = details.reduce((sum, detail) => {
    const quantity = selected[detail.id_venta_detalle]
    if (!quantity) return sum
    const unitSubtotal = detail.subtotal / detail.cantidad
    return sum + unitSubtotal * quantity
  }, 0)

  function toggleProduct(detail: OrderLine): void {
    setSelected((current) => {
      if (current[detail.id_venta_detalle]) {
        const next = { ...current }
        delete next[detail.id_venta_detalle]
        return next
      }

      return { ...current, [detail.id_venta_detalle]: 1 }
    })

    setErrors((current) => {
      if (!current.items) return current
      const next = { ...current }
      delete next.items
      return next
    })
    setGeneralError('')
  }

  function updateQuantity(
    idVentaDetalle: number,
    quantity: number,
    max: number,
  ): void {
    setSelected((current) => {
      if (!current[idVentaDetalle]) return current
      return {
        ...current,
        [idVentaDetalle]: Math.min(Math.max(1, quantity), max),
      }
    })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors: FormErrors = {}

    if (!motivo) {
      nextErrors.motivo = 'Selecciona un motivo para la devolución.'
    } else if (motivo.trim().length < 5) {
      nextErrors.motivo = 'El motivo debe tener al menos 5 caracteres.'
    }

    if (descripcion.trim().length > 1000) {
      nextErrors.descripcion =
        'La descripción no puede superar los 1000 caracteres.'
    }

    if (selectedItems.length === 0) {
      nextErrors.items =
        'Selecciona al menos un producto para devolver.'
    } else {
      const invalidItem = selectedItems.some((item) => {
        const detail = details.find(
          (line) => line.id_venta_detalle === item.id_venta_detalle,
        )
        return (
          !detail ||
          item.cantidad < 1 ||
          item.cantidad > detail.cantidad
        )
      })

      if (invalidItem) {
        nextErrors.items =
          'Revisa las cantidades seleccionadas para cada producto.'
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setGeneralError('Revisa los campos marcados para continuar.')
      return
    }

    setErrors({})
    setGeneralError('')
    createReturn.mutate({
      motivo: motivo.trim(),
      descripcion: descripcion.trim() || null,
      items: selectedItems,
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to={`/account/orders/${order.id_venta}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver al pedido
        </Link>

        <div className="mt-4 flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <RotateCcw className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
              Devoluciones
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">
              Solicitar devolución
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Pedido {formatOrderNumber(order)} · {details.length}{' '}
              {details.length === 1 ? 'producto' : 'productos'}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-start">
          <div className="space-y-6">
            <Card>
              <CardHeader className="items-start">
                <div>
                  <CardTitle>Productos a devolver</CardTitle>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                    Selecciona los productos y ajusta la cantidad de unidades.
                  </p>
                </div>
              </CardHeader>

              <CardContent>
                <ul className="space-y-3">
                  {details.map((detail) => {
                    const quantity = selected[detail.id_venta_detalle]
                    const isSelected = quantity !== undefined
                    const name =
                      detail.producto?.nombre_producto ??
                      `Producto #${detail.id_producto}`
                    const unitSubtotal = detail.subtotal / detail.cantidad

                    return (
                      <li
                        key={detail.id_venta_detalle}
                        className={cn(
                          'rounded-card border p-4 transition-colors',
                          isSelected
                            ? 'border-primary/40 bg-primary/5'
                            : 'border-line bg-cream',
                        )}
                      >
                        <div className="flex gap-3">
                          <Checkbox
                            id={`return-product-${detail.id_venta_detalle}`}
                            checked={isSelected}
                            onChange={() => toggleProduct(detail)}
                            aria-label={`Seleccionar ${name}`}
                            className="mt-1"
                          />

                          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-control border border-line bg-sand">
                            {detail.producto?.imagen_url ? (
                              <img
                                src={detail.producto.imagen_url}
                                alt={name}
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-ink-muted">
                                <Package
                                  className="h-6 w-6"
                                  aria-hidden="true"
                                />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-ink">
                              {name}
                            </p>
                            <p className="mt-0.5 text-xs text-ink-muted">
                              Comprado: {detail.cantidad} ·{' '}
                              {formatCurrency(detail.precio)} c/u
                            </p>

                            {isSelected ? (
                              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                                <QuantitySelector
                                  value={quantity}
                                  max={detail.cantidad}
                                  onChange={(next) =>
                                    updateQuantity(
                                      detail.id_venta_detalle,
                                      next,
                                      detail.cantidad,
                                    )
                                  }
                                />
                                <span className="text-sm font-semibold text-ink tabular-nums">
                                  {formatCurrency(unitSubtotal * quantity)}
                                </span>
                              </div>
                            ) : (
                              <p className="mt-2 text-xs text-ink-muted">
                                Marca el producto para incluirlo en la
                                solicitud.
                              </p>
                            )}
                          </div>
                        </div>
                      </li>
                    )
                  })}
                </ul>

                {errors.items && (
                  <p
                    role="alert"
                    className="mt-4 rounded-control border border-danger/30 bg-danger/10 px-3 py-2 text-sm font-medium text-danger"
                  >
                    {errors.items}
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="items-start">
                <div>
                  <CardTitle>Motivo de la devolución</CardTitle>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                    Cuéntanos qué ocurrió para poder ayudarte mejor.
                  </p>
                </div>
              </CardHeader>

              <CardContent className="space-y-5">
                <Field
                  label="Motivo"
                  htmlFor="return-motivo"
                  error={errors.motivo}
                  required
                >
                  <Select
                    id="return-motivo"
                    value={motivo}
                    onChange={(event) => {
                      setMotivo(event.target.value)
                      if (errors.motivo) {
                        setErrors((current) => {
                          const next = { ...current }
                          delete next.motivo
                          return next
                        })
                      }
                      setGeneralError('')
                    }}
                    error={Boolean(errors.motivo)}
                  >
                    <option value="">Selecciona un motivo</option>
                    {RETURN_REASONS.map((reason) => (
                      <option key={reason} value={reason}>
                        {reason}
                      </option>
                    ))}
                  </Select>
                </Field>

                <div>
                  <Field
                    label="Descripción"
                    htmlFor="return-descripcion"
                    hint="Opcional. Incluye detalles que nos ayuden a revisar el producto."
                    error={errors.descripcion}
                  >
                    <Textarea
                      id="return-descripcion"
                      rows={4}
                      maxLength={1000}
                      value={descripcion}
                      onChange={(event) => {
                        setDescripcion(event.target.value)
                        if (errors.descripcion) {
                          setErrors((current) => {
                            const next = { ...current }
                            delete next.descripcion
                            return next
                          })
                        }
                        setGeneralError('')
                      }}
                      placeholder="Describe el problema o cualquier detalle adicional..."
                      error={Boolean(errors.descripcion)}
                    />
                  </Field>
                  <p className="mt-1 text-right text-xs text-ink-muted">
                    {descripcion.length}/1000
                  </p>
                </div>

                <div className="rounded-control border border-line bg-sand/40 px-3 py-2.5 text-xs leading-relaxed text-ink-muted">
                  Revisaremos el estado del producto antes de aprobar la
                  devolución. Conserva el empaque y los accesorios originales.
                </div>
              </CardContent>
            </Card>
          </div>

          <Card variant="sand" className="lg:sticky lg:top-24">
            <CardHeader className="items-start">
              <div>
                <CardTitle>Resumen de la solicitud</CardTitle>
                <p className="mt-1 text-sm text-ink-muted">
                  Revisa tu selección antes de enviarla.
                </p>
              </div>
            </CardHeader>

            <CardContent>
              <dl className="space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Productos seleccionados</dt>
                  <dd className="font-semibold text-ink">
                    {selectedItems.length}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Unidades</dt>
                  <dd className="font-semibold text-ink">{selectedUnits}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Valor de productos</dt>
                  <dd className="font-semibold text-ink tabular-nums">
                    {formatCurrency(selectedSubtotal)}
                  </dd>
                </div>
              </dl>

              <p className="mt-4 rounded-control border border-line bg-cream/70 px-3 py-2.5 text-xs leading-relaxed text-ink-muted">
                El monto final se confirma al revisar la solicitud e incluye
                descuentos e impuestos aplicables.
              </p>

              {generalError && (
                <p
                  role="alert"
                  className="mt-4 rounded-control border border-danger/30 bg-danger/10 px-3 py-2 text-sm font-medium text-danger"
                >
                  {generalError}
                </p>
              )}

              <Button
                type="submit"
                fullWidth
                loading={createReturn.isPending}
                className="mt-5"
                leftIcon={<Send className="h-4 w-4" aria-hidden="true" />}
              >
                {createReturn.isPending
                  ? 'Enviando solicitud…'
                  : 'Enviar solicitud'}
              </Button>

              <Link
                to={`/account/orders/${order.id_venta}`}
                className="mt-3 flex h-10 w-full items-center justify-center text-sm font-medium text-ink-muted transition-colors hover:text-primary"
              >
                Cancelar y volver al pedido
              </Link>
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  )
}

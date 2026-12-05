import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  CheckCircle2,
  PackageCheck,
  RotateCcw,
  XCircle,
} from 'lucide-react'
import { api } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import type { ReturnRequest, ReturnStatus } from '../../types'
import { cn } from '../../utils/cn'
import { formatOrderNumber } from '../../utils/orders'
import { getReturnStatus, isActiveReturn } from '../../utils/returns'
import {
  Badge,
  Button,
  Field,
  Input,
  Modal,
  Select,
  Textarea,
  formatCurrency,
} from '../ui'

type ReturnAction = 'aprobar' | 'rechazar' | 'recibir' | 'reembolsar'

const ACTION_META: Record<
  ReturnAction,
  { label: string; description: string; icon: typeof CheckCircle2 }
> = {
  aprobar: {
    label: 'Aprobar',
    description: 'La solicitud pasa a aprobada para esperar el producto.',
    icon: CheckCircle2,
  },
  recibir: {
    label: 'Marcar recibida',
    description: 'Confirma que el producto llegó y está listo para reembolso.',
    icon: PackageCheck,
  },
  reembolsar: {
    label: 'Reembolsar',
    description: 'Registra el reembolso y cierra la solicitud.',
    icon: RotateCcw,
  },
  rechazar: {
    label: 'Rechazar',
    description: 'Cierra la solicitud sin reembolso.',
    icon: XCircle,
  },
}

const REFUND_METHODS = [
  'Transferencia bancaria',
  'Reembolso a tarjeta',
  'Efectivo',
  'Otro',
]

function actionsForStatus(status: ReturnStatus): ReturnAction[] {
  switch (status) {
    case 'pendiente':
      return ['aprobar', 'rechazar']
    case 'aprobada':
      return ['recibir', 'reembolsar', 'rechazar']
    case 'recibida':
      return ['reembolsar', 'rechazar']
    default:
      return []
  }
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

export interface ReturnResolutionDialogProps {
  request: ReturnRequest | null
  onClose: () => void
}

/**
 * Permite aprobar, rechazar, marcar como recibida o reembolsar una devolución.
 */
export function ReturnResolutionDialog({
  request,
  onClose,
}: ReturnResolutionDialogProps) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [action, setAction] = useState<ReturnAction | ''>('')
  const [notas, setNotas] = useState('')
  const [metodo, setMetodo] = useState(REFUND_METHODS[0])
  const [referencia, setReferencia] = useState('')
  const [monto, setMonto] = useState('')
  const [error, setError] = useState('')

  const availableActions = request
    ? actionsForStatus(request.estado)
    : []

  useEffect(() => {
    if (!request) return
    setAction(actionsForStatus(request.estado)[0] ?? '')
    setNotas('')
    setMetodo(REFUND_METHODS[0])
    setReferencia('')
    setMonto(String(request.monto_solicitado))
    setError('')
  }, [request?.id_solicitud, request?.estado])

  const resolve = useMutation({
    mutationFn: async () => {
      if (!request || !action) return

      const payload: Record<string, unknown> = {
        accion: action,
        notas: notas.trim() || undefined,
      }

      if (action === 'reembolsar') {
        payload.metodo_reembolso = metodo
        payload.referencia_reembolso = referencia.trim() || undefined
        payload.monto_reembolsado = Number(monto)
      }

      await api.patch(`/admin/returns/${request.id_solicitud}`, payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-returns'] })
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
      toast.success(
        'Devolución actualizada',
        'La solicitud de devolución se resolvió correctamente.',
      )
      onClose()
    },
    onError: (mutationError: unknown) => {
      setError(
        readApiError(
          mutationError,
          'No se pudo resolver la solicitud de devolución.',
        ),
      )
    },
  })

  const status = request ? getReturnStatus(request.estado) : null
  const active = request ? isActiveReturn(request.estado) : false
  const selected = action ? ACTION_META[action] : null

  return (
    <Modal
      open={request !== null}
      onClose={() => {
        if (!resolve.isPending) onClose()
      }}
      title="Resolver devolución"
      description={
        request
          ? `SOL-${String(request.id_solicitud).padStart(5, '0')} · Pedido ${formatOrderNumber({ id_venta: request.id_venta })}`
          : undefined
      }
      size="md"
      footer={
        <>
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={resolve.isPending}
          >
            Cancelar
          </Button>
          {active && (
            <Button
              type="submit"
              form="return-resolution-form"
              loading={resolve.isPending}
              disabled={!action}
              variant={action === 'rechazar' ? 'danger' : 'primary'}
            >
              {selected ? `Confirmar ${selected.label.toLowerCase()}` : 'Confirmar'}
            </Button>
          )}
        </>
      }
    >
      {request && status && (
        <form
          id="return-resolution-form"
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            setError('')
            resolve.mutate()
          }}
        >
          <div className="rounded-control border border-line bg-sand/40 px-3.5 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant={status.variant} size="sm">
                {status.label}
              </Badge>
              <span className="font-display text-sm font-bold text-ink tabular-nums">
                {formatCurrency(request.monto_solicitado)}
              </span>
            </div>
            <p className="mt-2 text-sm font-medium text-ink">
              {request.motivo}
            </p>
            {request.descripcion && (
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                {request.descripcion}
              </p>
            )}
            <p className="mt-2 text-xs text-ink-muted">
              {request.detalle?.length ?? 0}{' '}
              {request.detalle?.length === 1 ? 'producto' : 'productos'} ·{' '}
              {(request.detalle ?? []).reduce(
                (total, detail) => total + detail.cantidad,
                0,
              )}{' '}
              unidades
            </p>
          </div>

          {active ? (
            <>
              <div>
                <p className="text-sm font-medium text-ink">Acción</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {availableActions.map((nextAction) => {
                    const meta = ACTION_META[nextAction]
                    const Icon = meta.icon
                    const isSelected = action === nextAction

                    return (
                      <button
                        key={nextAction}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setAction(nextAction)}
                        className={cn(
                          'flex items-start gap-2.5 rounded-control border px-3 py-2.5 text-left transition-colors',
                          isSelected
                            ? nextAction === 'rechazar'
                              ? 'border-danger bg-danger/10 text-danger'
                              : 'border-primary bg-primary/10 text-ink'
                            : 'border-line bg-cream text-ink hover:bg-sand/50',
                        )}
                      >
                        <Icon
                          className={cn(
                            'mt-0.5 h-4 w-4 shrink-0',
                            isSelected
                              ? nextAction === 'rechazar'
                                ? 'text-danger'
                                : 'text-primary'
                              : 'text-ink-muted',
                          )}
                          aria-hidden="true"
                        />
                        <span>
                          <span className="block text-sm font-semibold">
                            {meta.label}
                          </span>
                          <span className="mt-0.5 block text-xs leading-relaxed text-ink-muted">
                            {meta.description}
                          </span>
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {action === 'reembolsar' && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field
                    label="Método de reembolso"
                    htmlFor="return-refund-method"
                    required
                  >
                    <Select
                      id="return-refund-method"
                      value={metodo}
                      onChange={(event) => setMetodo(event.target.value)}
                      required
                    >
                      {REFUND_METHODS.map((method) => (
                        <option key={method} value={method}>
                          {method}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  <Field
                    label="Monto a reembolsar"
                    htmlFor="return-refund-amount"
                    required
                    hint={`Máximo ${formatCurrency(request.monto_solicitado)}`}
                  >
                    <Input
                      id="return-refund-amount"
                      type="number"
                      inputMode="decimal"
                      min={0.01}
                      max={request.monto_solicitado}
                      step={0.01}
                      value={monto}
                      onChange={(event) => setMonto(event.target.value)}
                      required
                    />
                  </Field>

                  <Field
                    label="Referencia del reembolso"
                    htmlFor="return-refund-reference"
                    hint="Opcional. Folio o número de operación."
                    className="sm:col-span-2"
                  >
                    <Input
                      id="return-refund-reference"
                      value={referencia}
                      onChange={(event) => setReferencia(event.target.value)}
                      placeholder="Ej. TRX-2026-00123"
                    />
                  </Field>
                </div>
              )}

              <Field
                label="Notas internas"
                htmlFor="return-resolution-notes"
                hint="Opcional. Se guardan junto con la resolución."
              >
                <Textarea
                  id="return-resolution-notes"
                  value={notas}
                  onChange={(event) => setNotas(event.target.value)}
                  rows={3}
                  placeholder="Detalles de la revisión o del reembolso"
                />
              </Field>

              {selected && (
                <p
                  className={cn(
                    'rounded-control border px-3.5 py-2.5 text-xs leading-relaxed',
                    action === 'rechazar'
                      ? 'border-danger/30 bg-danger/10 text-danger'
                      : 'border-warning/30 bg-warning/10 text-warning',
                  )}
                >
                  {selected.description} Esta acción no se puede deshacer.
                </p>
              )}
            </>
          ) : (
            <p className="rounded-control border border-line bg-sand/40 px-3.5 py-2.5 text-sm text-ink-muted">
              Esta solicitud ya fue resuelta y no admite más acciones.
            </p>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-control border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
            >
              {error}
            </p>
          )}
        </form>
      )}
    </Modal>
  )
}

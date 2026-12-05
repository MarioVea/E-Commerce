import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, AlertTriangle } from 'lucide-react'
import { api } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import type { Order } from '../../types'
import {
  formatOrderNumber,
  getNextOrderStatuses,
  getOrderStatus,
} from '../../utils/orders'
import { Badge, Button, Field, Input, Modal, Select } from '../ui'

export interface OrderStatusDialogProps {
  order: Order | null
  onClose: () => void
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

/**
 * Diálogo para cambiar el estado de un pedido solo entre transiciones válidas.
 */
export function OrderStatusDialog({ order, onClose }: OrderStatusDialogProps) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [estado, setEstado] = useState('')
  const [transportista, setTransportista] = useState('')
  const [numeroGuia, setNumeroGuia] = useState('')
  const [error, setError] = useState('')

  const currentStatus = order?.estado_venta?.nombre_estado ?? ''
  const nextStates = getNextOrderStatuses(currentStatus)

  useEffect(() => {
    if (!order) return
    setEstado(getNextOrderStatuses(order.estado_venta?.nombre_estado)[0] ?? '')
    setTransportista(order.transportista ?? '')
    setNumeroGuia(order.numero_guia ?? '')
    setError('')
  }, [order?.id_venta, order?.estado_venta?.nombre_estado])

  const updateStatus = useMutation({
    mutationFn: async () => {
      if (!order || !estado) return

      await api.patch(`/admin/orders/${order.id_venta}/status`, {
        estado,
        ...(estado === 'Enviada'
          ? {
              transportista: transportista.trim() || undefined,
              numero_guia: numeroGuia.trim() || undefined,
            }
          : {}),
      })
    },
    onSuccess: () => {
      if (!order) return
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] })
      queryClient.invalidateQueries({
        queryKey: ['admin-order', order.id_venta],
      })
      queryClient.invalidateQueries({ queryKey: ['admin-returns'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
      toast.success(
        'Estado actualizado',
        `El pedido cambió a ${estado}.`,
      )
      onClose()
    },
    onError: (mutationError: unknown) => {
      setError(
        readApiError(
          mutationError,
          'No se pudo actualizar el estado del pedido.',
        ),
      )
    },
  })

  const currentMeta = getOrderStatus(currentStatus)
  const nextMeta = estado ? getOrderStatus(estado) : null
  const isShipping = estado === 'Enviada'

  return (
    <Modal
      open={order !== null}
      onClose={() => {
        if (!updateStatus.isPending) onClose()
      }}
      title="Cambiar estado del pedido"
      description={
        order
          ? `${formatOrderNumber(order)} · Estado actual: ${currentStatus || 'Sin estado'}`
          : undefined
      }
      size="sm"
      footer={
        <>
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={updateStatus.isPending}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="order-status-form"
            loading={updateStatus.isPending}
            disabled={!estado}
          >
            Confirmar cambio
          </Button>
        </>
      }
    >
      {order && nextStates.length === 0 ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-control border border-line bg-sand/50 px-3.5 py-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-warning"
              aria-hidden="true"
            />
            <p className="text-sm leading-relaxed text-ink-muted">
              Este pedido está en un estado final y no admite más cambios.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2">
            <Badge variant={currentMeta.variant} size="md">
              {currentMeta.label}
            </Badge>
          </div>
        </div>
      ) : (
        <form
          id="order-status-form"
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            setError('')
            updateStatus.mutate()
          }}
        >
          <div className="flex flex-wrap items-center justify-center gap-2 rounded-control border border-line bg-sand/40 px-3.5 py-3">
            <Badge variant={currentMeta.variant} size="md">
              {currentMeta.label}
            </Badge>
            <ArrowRight
              className="h-4 w-4 text-ink-muted"
              aria-hidden="true"
            />
            {nextMeta ? (
              <Badge variant={nextMeta.variant} size="md">
                {nextMeta.label}
              </Badge>
            ) : (
              <span className="text-sm text-ink-muted">Selecciona un estado</span>
            )}
          </div>

          <Field
            label="Nuevo estado"
            htmlFor="order-next-status"
            required
            hint="Solo se muestran las transiciones permitidas desde el estado actual."
          >
            <Select
              id="order-next-status"
              value={estado}
              onChange={(event) => setEstado(event.target.value)}
              required
            >
              {nextStates.map((nextState) => (
                <option key={nextState} value={nextState}>
                  {nextState}
                </option>
              ))}
            </Select>
          </Field>

          {isShipping && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                label="Transportista"
                htmlFor="order-carrier"
                hint="Opcional al marcar como enviada."
              >
                <Input
                  id="order-carrier"
                  value={transportista}
                  onChange={(event) => setTransportista(event.target.value)}
                  placeholder="Ej. Estafeta"
                />
              </Field>

              <Field
                label="Número de guía"
                htmlFor="order-tracking-number"
                hint="Opcional al marcar como enviada."
              >
                <Input
                  id="order-tracking-number"
                  value={numeroGuia}
                  onChange={(event) => setNumeroGuia(event.target.value)}
                  placeholder="Ej. 1234567890"
                />
              </Field>
            </div>
          )}

          <p className="rounded-control border border-warning/30 bg-warning/10 px-3.5 py-2.5 text-xs leading-relaxed text-warning">
            Al confirmar, el estado del pedido se actualizará y esta acción no
            se puede deshacer.
          </p>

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

import type { BadgeVariant } from '../components/ui/Badge'
import type { ReturnStatus } from '../types'

export interface ReturnStatusMeta {
  label: string
  variant: BadgeVariant
  description: string
}

export const RETURN_STATUS_META: Record<ReturnStatus, ReturnStatusMeta> = {
  pendiente: {
    label: 'Pendiente',
    variant: 'warning',
    description:
      'Recibimos tu solicitud y nuestro equipo la revisará en breve.',
  },
  aprobada: {
    label: 'Aprobada',
    variant: 'primary',
    description:
      'Tu solicitud fue aprobada. Prepara el producto para enviarlo de vuelta.',
  },
  rechazada: {
    label: 'Rechazada',
    variant: 'danger',
    description: 'La solicitud no pudo aprobarse. Revisa las notas del equipo.',
  },
  recibida: {
    label: 'Recibida',
    variant: 'olive',
    description:
      'Recibimos el producto y estamos revisando su estado.',
  },
  reembolsada: {
    label: 'Reembolsada',
    variant: 'success',
    description: 'El reembolso de tu devolución se completó.',
  },
}

const FALLBACK_RETURN_STATUS: ReturnStatusMeta = {
  label: 'En revisión',
  variant: 'neutral',
  description: 'Consulta el estado de tu solicitud con el equipo de soporte.',
}

export function getReturnStatus(status?: string | null): ReturnStatusMeta {
  if (status && status in RETURN_STATUS_META) {
    return RETURN_STATUS_META[status as ReturnStatus]
  }

  return FALLBACK_RETURN_STATUS
}

export function isActiveReturn(status: ReturnStatus): boolean {
  return (
    status === 'pendiente' || status === 'aprobada' || status === 'recibida'
  )
}

import type { BadgeVariant } from '../components/ui/Badge'
import type { SupportStatus } from '../types'

export interface SupportStatusMeta {
  label: string
  variant: BadgeVariant
  description: string
}

export const SUPPORT_STATUS_META: Record<SupportStatus, SupportStatusMeta> = {
  nuevo: {
    label: 'Recibida',
    variant: 'warning',
    description:
      'Tu mensaje quedó registrado y será asignado a nuestro equipo.',
  },
  en_revision: {
    label: 'En revisión',
    variant: 'primary',
    description: 'Estamos revisando tu consulta para darte una respuesta.',
  },
  respondido: {
    label: 'Respondida',
    variant: 'success',
    description: 'Nuestro equipo ya respondió tu solicitud.',
  },
  cerrado: {
    label: 'Cerrada',
    variant: 'neutral',
    description: 'Esta solicitud fue marcada como cerrada.',
  },
}

const FALLBACK_SUPPORT_STATUS: SupportStatusMeta = {
  label: 'En proceso',
  variant: 'neutral',
  description: 'Tu solicitud se encuentra en seguimiento.',
}

export function getSupportStatus(status?: string | null): SupportStatusMeta {
  if (status && status in SUPPORT_STATUS_META) {
    return SUPPORT_STATUS_META[status as SupportStatus]
  }

  return FALLBACK_SUPPORT_STATUS
}

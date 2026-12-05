import type { BadgeVariant } from '../components/ui/Badge'
import type { Order } from '../types'

export interface OrderStatusMeta {
  label: string
  variant: BadgeVariant
  description: string
}

export const ORDER_STATUS_META: Record<string, OrderStatusMeta> = {
  Pendiente: {
    label: 'Pendiente',
    variant: 'warning',
    description: 'Estamos confirmando el pago de tu pedido.',
  },
  Pagada: {
    label: 'Pagada',
    variant: 'primary',
    description: 'Tu pago fue confirmado y estamos preparando el envío.',
  },
  Enviada: {
    label: 'Enviada',
    variant: 'olive',
    description: 'Tu pedido ya está en camino.',
  },
  Entregada: {
    label: 'Entregada',
    variant: 'success',
    description: 'Tu pedido fue entregado correctamente.',
  },
  Cancelada: {
    label: 'Cancelada',
    variant: 'danger',
    description: 'Este pedido fue cancelado.',
  },
  Devuelta: {
    label: 'Devuelta',
    variant: 'neutral',
    description: 'Registramos la devolución de este pedido.',
  },
}

export const FALLBACK_ORDER_STATUS: OrderStatusMeta = {
  label: 'En proceso',
  variant: 'neutral',
  description: 'Consulta el estado de tu pedido con el equipo de soporte.',
}

export function getOrderStatus(name?: string | null): OrderStatusMeta {
  return (name && ORDER_STATUS_META[name]) || FALLBACK_ORDER_STATUS
}

const longDateFormatter = new Intl.DateTimeFormat('es-MX', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
})

const timeFormatter = new Intl.DateTimeFormat('es-MX', {
  hour: '2-digit',
  minute: '2-digit',
})

export interface FormattedOrderDate {
  date: string
  time: string
  full: string
}

export function formatOrderDate(value?: string | null): FormattedOrderDate {
  if (!value) {
    return { date: 'Fecha no disponible', time: '', full: 'Fecha no disponible' }
  }

  const parsed = new Date(value)

  if (Number.isNaN(parsed.getTime())) {
    return { date: 'Fecha no disponible', time: '', full: 'Fecha no disponible' }
  }

  const date = longDateFormatter.format(parsed)
  const time = timeFormatter.format(parsed)

  return { date, time, full: `${date} · ${time}` }
}

export function formatOrderNumber(
  order: Pick<Order, 'id_venta' | 'numero_pedido'>,
): string {
  return (
    order.numero_pedido ?? `ORD-${String(order.id_venta).padStart(6, '0')}`
  )
}

export const ORDER_TRANSITIONS: Record<string, string[]> = {
  Pendiente: ['Pagada', 'Cancelada'],
  Pagada: ['Enviada', 'Cancelada'],
  Enviada: ['Entregada', 'Devuelta'],
  Entregada: ['Devuelta'],
  Cancelada: [],
  Devuelta: [],
}

export function getNextOrderStatuses(status?: string | null): string[] {
  if (!status) return []
  return ORDER_TRANSITIONS[status] ?? []
}

export function canTransitionOrder(
  current?: string | null,
  next?: string | null,
): boolean {
  if (!current || !next) return false
  return getNextOrderStatuses(current).includes(next)
}

export function canCancelOrder(status?: string | null): boolean {
  return status === 'Pendiente' || status === 'Pagada'
}

export function canReturnOrder(status?: string | null): boolean {
  return status === 'Entregada'
}

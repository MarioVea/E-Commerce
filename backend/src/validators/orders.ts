import { z } from 'zod'

const ORDER_STATES = [
  'Pendiente',
  'Pagada',
  'Enviada',
  'Entregada',
  'Cancelada',
  'Devuelta',
] as const

export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        id_producto_color: z.coerce.number().int().positive(),
        cantidad: z.coerce.number().int().positive(),
      }),
    )
    .min(1, 'El carrito está vacío'),
})

export const updateOrderStatusSchema = z.object({
  estado: z.enum(ORDER_STATES),
})

export const orderHistoryQuerySchema = z.object({
  estado: z.enum(ORDER_STATES).optional(),
})

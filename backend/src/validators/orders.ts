import { z } from 'zod'

const ORDER_STATES = [
  'Pendiente',
  'Pagada',
  'Enviada',
  'Entregada',
  'Cancelada',
  'Devuelta',
] as const

const orderItemSchema = z.object({
  id_producto_color: z.coerce
    .number()
    .int('La variante debe ser un número entero')
    .positive('La variante del producto no es válida'),
  cantidad: z.coerce
    .number()
    .int('La cantidad debe ser un número entero')
    .positive('La cantidad debe ser mayor que cero'),
})

export const orderItemsSchema = z.array(orderItemSchema).min(1, 'El carrito está vacío')

const couponCodeSchema = z
  .string()
  .trim()
  .min(1, 'El código del cupón es obligatorio')
  .max(50, 'El código del cupón es demasiado largo')

export const createOrderSchema = z.object({
  items: orderItemsSchema,
  codigo_cupon: couponCodeSchema.optional(),
  id_direccion_envio: z.coerce
    .number()
    .int('La dirección de envío debe ser un número entero')
    .positive('La dirección de envío no es válida')
    .optional(),
  id_metodo_envio: z.coerce
    .number()
    .int('El método de envío debe ser un número entero')
    .positive('El método de envío no es válido')
    .optional(),
  id_metodo_pago: z.coerce
    .number()
    .int('El método de pago debe ser un número entero')
    .positive('El método de pago no es válido')
    .optional(),
})

export const couponValidationSchema = z.object({
  codigo: couponCodeSchema,
  items: orderItemsSchema,
})

export const updateOrderStatusSchema = z.object({
  estado: z.enum(ORDER_STATES),
})

export const orderHistoryQuerySchema = z.object({
  estado: z.enum(ORDER_STATES).optional(),
})

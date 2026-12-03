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

export const quoteOrderSchema = createOrderSchema.pick({
  items: true,
  codigo_cupon: true,
  id_direccion_envio: true,
  id_metodo_envio: true,
})

export const couponValidationSchema = z.object({
  codigo: couponCodeSchema,
  items: orderItemsSchema,
})

export const updateOrderStatusSchema = z.object({
  estado: z.enum(ORDER_STATES),
  transportista: z
    .string()
    .trim()
    .max(120, 'El transportista es demasiado largo')
    .optional(),
  numero_guia: z
    .string()
    .trim()
    .max(120, 'El número de guía es demasiado largo')
    .optional(),
})

export const orderHistoryQuerySchema = z.object({
  estado: z.enum(ORDER_STATES).optional(),
})

const dateOnlySchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener el formato AAAA-MM-DD')

export const adminOrderListQuerySchema = z
  .object({
    q: z
      .string()
      .trim()
      .max(100, 'La búsqueda no puede superar los 100 caracteres')
      .optional(),
    estado: z.enum(ORDER_STATES).optional(),
    id_usuario: z.coerce
      .number()
      .int('El usuario debe ser un número entero')
      .positive('El usuario no es válido')
      .optional(),
    id_metodo_pago: z.coerce
      .number()
      .int('El método de pago debe ser un número entero')
      .positive('El método de pago no es válido')
      .optional(),
    desde: dateOnlySchema.optional(),
    hasta: dateOnlySchema.optional(),
    page: z.coerce
      .number()
      .int('La página debe ser un número entero')
      .min(1, 'La página debe ser mayor que cero')
      .default(1),
    limit: z.coerce
      .number()
      .int('El límite debe ser un número entero')
      .min(1, 'El límite debe ser mayor que cero')
      .max(100, 'El límite no puede superar los 100 registros')
      .default(20),
  })
  .refine(
    (data) =>
      !data.desde || !data.hasta || data.desde <= data.hasta,
    'La fecha inicial no puede ser posterior a la fecha final',
  )

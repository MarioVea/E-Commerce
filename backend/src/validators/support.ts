import { z } from 'zod'

export const SUPPORT_STATES = [
  'nuevo',
  'en_revision',
  'respondido',
  'cerrado',
] as const

export const createSupportSchema = z.object({
  nombre_contacto: z
    .string()
    .trim()
    .min(2, 'El nombre es obligatorio')
    .max(120, 'El nombre es demasiado largo'),
  correo_contacto: z
    .string()
    .trim()
    .email('El correo electrónico no es válido')
    .max(150, 'El correo electrónico es demasiado largo'),
  asunto: z
    .string()
    .trim()
    .min(3, 'El asunto debe tener al menos 3 caracteres')
    .max(200, 'El asunto es demasiado largo'),
  mensaje: z
    .string()
    .trim()
    .min(10, 'El mensaje debe tener al menos 10 caracteres')
    .max(3000, 'El mensaje no puede superar los 3000 caracteres'),
  id_venta: z.coerce
    .number()
    .int('El pedido debe ser un número entero')
    .positive('El pedido no es válido')
    .optional(),
})

export const supportListQuerySchema = z.object({
  estado: z.enum(SUPPORT_STATES).optional(),
})

export const respondSupportSchema = z.object({
  respuesta: z
    .string()
    .trim()
    .min(5, 'La respuesta debe tener al menos 5 caracteres')
    .max(3000, 'La respuesta no puede superar los 3000 caracteres'),
  estado: z
    .enum(['en_revision', 'respondido', 'cerrado'])
    .optional(),
})

export type CreateSupportInput = z.infer<typeof createSupportSchema>
export type SupportListFilters = z.infer<typeof supportListQuerySchema>

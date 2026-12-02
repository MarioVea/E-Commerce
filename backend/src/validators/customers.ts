import { z } from 'zod'

const dateOnlySchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener el formato AAAA-MM-DD')

export const customerListQuerySchema = z
  .object({
    q: z
      .string()
      .trim()
      .max(100, 'La búsqueda no puede superar los 100 caracteres')
      .optional(),
    id_estado: z.coerce
      .number()
      .int('El estado debe ser un número entero')
      .positive('El estado no es válido')
      .optional(),
    solo_con_compras: z
      .enum(['true', 'false'])
      .transform((value) => value === 'true')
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
    (data) => !data.desde || !data.hasta || data.desde <= data.hasta,
    'La fecha inicial no puede ser posterior a la fecha final',
  )

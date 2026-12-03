import { z } from 'zod'

const ORDER_STATES = [
  'Pendiente',
  'Pagada',
  'Enviada',
  'Entregada',
  'Cancelada',
  'Devuelta',
] as const

const dateOnlySchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener el formato AAAA-MM-DD')

const reportFields = {
  desde: dateOnlySchema.optional(),
  hasta: dateOnlySchema.optional(),
  estado: z.enum(ORDER_STATES).optional(),
}

export const reportQuerySchema = z
  .object(reportFields)
  .refine(
    (data) => !data.desde || !data.hasta || data.desde <= data.hasta,
    'La fecha inicial no puede ser posterior a la fecha final',
  )

export const topProductsQuerySchema = z
  .object({
    ...reportFields,
    limit: z.coerce
      .number()
      .int('El límite debe ser un número entero')
      .min(1, 'El límite debe ser mayor que cero')
      .max(100, 'El límite no puede superar los 100 registros')
      .default(10),
  })
  .refine(
    (data) => !data.desde || !data.hasta || data.desde <= data.hasta,
    'La fecha inicial no puede ser posterior a la fecha final',
  )

export type ReportFilters = z.infer<typeof reportQuerySchema>
export type TopProductsFilters = z.infer<typeof topProductsQuerySchema>

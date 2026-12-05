import { z } from 'zod'

export const createReturnSchema = z.object({
  motivo: z
    .string()
    .trim()
    .min(5, 'El motivo debe tener al menos 5 caracteres')
    .max(200, 'El motivo es demasiado largo'),
  descripcion: z
    .string()
    .trim()
    .max(1000, 'La descripción no puede superar los 1000 caracteres')
    .optional()
    .nullable(),
  items: z
    .array(
      z.object({
        id_venta_detalle: z.coerce
          .number()
          .int('El detalle del pedido no es válido')
          .positive('El detalle del pedido no es válido'),
        cantidad: z.coerce
          .number()
          .int('La cantidad debe ser un número entero')
          .positive('La cantidad debe ser mayor que cero'),
      }),
    )
    .min(1, 'Debes seleccionar al menos un producto para devolver'),
})

export const returnActions = [
  'aprobar',
  'rechazar',
  'recibir',
  'reembolsar',
] as const

export const resolveReturnSchema = z
  .object({
    accion: z.enum(returnActions, 'La acción de devolución no es válida'),
    notas: z
      .string()
      .trim()
      .max(1000, 'Las notas no pueden superar los 1000 caracteres')
      .optional()
      .nullable(),
    metodo_reembolso: z
      .string()
      .trim()
      .max(80, 'El método de reembolso es demasiado largo')
      .optional()
      .nullable(),
    referencia_reembolso: z
      .string()
      .trim()
      .max(120, 'La referencia de reembolso es demasiado larga')
      .optional()
      .nullable(),
    monto_reembolsado: z.coerce
      .number()
      .min(0, 'El monto reembolsado no puede ser negativo')
      .optional(),
  })
  .refine(
    (data) =>
      data.accion !== 'reembolsar' ||
      Boolean(data.metodo_reembolso?.trim()),
    {
      message: 'El método de reembolso es obligatorio',
      path: ['metodo_reembolso'],
    },
  )

export type CreateReturnInput = z.infer<typeof createReturnSchema>
export type ResolveReturnInput = z.infer<typeof resolveReturnSchema>

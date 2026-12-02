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

export type CreateReturnInput = z.infer<typeof createReturnSchema>

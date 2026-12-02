import { z } from 'zod'

export const inventoryListQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(100, 'La búsqueda no puede superar los 100 caracteres')
    .optional(),
  id_producto: z.coerce
    .number()
    .int('El producto debe ser un número entero')
    .positive('El producto no es válido')
    .optional(),
  id_proveedor: z.coerce
    .number()
    .int('El proveedor debe ser un número entero')
    .positive('El proveedor no es válido')
    .optional(),
  bajo_minimo: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  agotado: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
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

export const updateInventorySchema = z
  .object({
    stock: z.coerce
      .number()
      .int('El stock debe ser un número entero')
      .min(0, 'El stock no puede ser negativo')
      .optional(),
    minimo: z.coerce
      .number()
      .int('El mínimo debe ser un número entero')
      .min(0, 'El mínimo no puede ser negativo')
      .optional(),
  })
  .refine(
    (data) => data.stock !== undefined || data.minimo !== undefined,
    'Debes enviar el stock, el mínimo o ambos',
  )

export type InventoryListQuery = z.infer<typeof inventoryListQuerySchema>
export type UpdateInventoryInput = z.infer<typeof updateInventorySchema>

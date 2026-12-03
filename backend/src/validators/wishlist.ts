import { z } from 'zod'

export const wishlistItemSchema = z.object({
  id_producto: z.coerce
    .number()
    .int('El identificador del producto debe ser un número entero')
    .positive('El identificador del producto no es válido'),
})

export type WishlistItemInput = z.infer<typeof wishlistItemSchema>

import { z } from 'zod'

const comentarioSchema = z
  .string()
  .trim()
  .max(1000, 'El comentario no puede superar los 1000 caracteres')
  .optional()
  .nullable()

export const createReviewSchema = z.object({
  calificacion: z.coerce
    .number()
    .int('La calificación debe ser un número entero')
    .min(1, 'La calificación mínima es 1')
    .max(5, 'La calificación máxima es 5'),
  comentario: comentarioSchema,
})

export const updateReviewSchema = z.object({
  calificacion: z.coerce
    .number()
    .int('La calificación debe ser un número entero')
    .min(1, 'La calificación mínima es 1')
    .max(5, 'La calificación máxima es 5'),
  comentario: comentarioSchema,
})

export type CreateReviewInput = z.infer<typeof createReviewSchema>
export type UpdateReviewInput = z.infer<typeof updateReviewSchema>

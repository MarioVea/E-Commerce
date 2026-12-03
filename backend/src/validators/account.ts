import { z } from 'zod'

const nombre = z
  .string()
  .trim()
  .min(2, 'El nombre debe tener al menos 2 caracteres')
  .max(80, 'El nombre es demasiado largo')

const primerApellido = z
  .string()
  .trim()
  .min(2, 'El primer apellido debe tener al menos 2 caracteres')
  .max(80, 'El primer apellido es demasiado largo')

const segundoApellido = z
  .string()
  .trim()
  .max(80, 'El segundo apellido es demasiado largo')
  .nullish()
  .transform((value) => (value ? value : null))

const fechaNacimiento = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener el formato AAAA-MM-DD')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00`)
    return !Number.isNaN(date.getTime()) && date <= new Date()
  }, 'Ingresa una fecha de nacimiento válida')
  .or(z.literal(''))
  .nullish()
  .transform((value) => (value ? value : null))

export const updateProfileSchema = z.object({
  nombre,
  primerApellido,
  segundoApellido,
  fechaNacimiento,
})

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>

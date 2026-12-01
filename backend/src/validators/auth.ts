import { z } from 'zod'

const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Ingresa tu correo electrónico')
  .email('Ingresa un correo electrónico válido')
  .max(254, 'El correo electrónico es demasiado largo')

const password = z
  .string()
  .min(6, 'La contraseña debe tener al menos 6 caracteres')
  .max(72, 'La contraseña no puede superar los 72 caracteres')

const fechaNacimiento = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener el formato AAAA-MM-DD')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00`)
    return !Number.isNaN(date.getTime()) && date <= new Date()
  }, 'Ingresa una fecha de nacimiento válida')
  .optional()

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

const fullName = z
  .string()
  .trim()
  .min(2, 'El nombre completo debe tener al menos 2 caracteres')
  .max(160, 'El nombre completo es demasiado largo')
  .optional()

export const registerSchema = z
  .object({
    email,
    password,
    fullName,
    nombre: nombre.optional(),
    primerApellido: primerApellido.optional(),
    segundoApellido,
    fechaNacimiento,
  })
  .superRefine((data, ctx) => {
    if (!data.nombre && !data.fullName) {
      ctx.addIssue({
        code: 'custom',
        path: ['nombre'],
        message: 'El nombre es obligatorio',
      })
    }

    if (!data.primerApellido && !data.fullName) {
      ctx.addIssue({
        code: 'custom',
        path: ['primerApellido'],
        message: 'El primer apellido es obligatorio',
      })
    }
  })

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'La contraseña es obligatoria'),
})

export const forgotPasswordSchema = z.object({
  email,
})

export const resetPasswordSchema = z.object({
  accessToken: z
    .string()
    .trim()
    .min(20, 'El enlace de recuperación no es válido'),
  refreshToken: z
    .string()
    .trim()
    .min(10, 'El enlace de recuperación no es válido'),
  password,
})

export const bootstrapSchema = z.object({
  email,
  password,
  fullName,
  nombre: nombre.optional(),
  primerApellido: primerApellido.optional(),
  segundoApellido,
  fechaNacimiento,
})

import { z } from 'zod'

const fechaNacimiento = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener el formato AAAA-MM-DD')
  .or(z.literal(''))
  .nullish()
  .transform((value) => (value ? value : null))

const baseUserFields = {
  nombre: z
    .string()
    .trim()
    .min(2, 'El nombre es demasiado corto')
    .max(80, 'El nombre es demasiado largo'),
  primerApellido: z
    .string()
    .trim()
    .min(2, 'El apellido es demasiado corto')
    .max(80, 'El apellido es demasiado largo'),
  segundoApellido: z
    .string()
    .trim()
    .max(80, 'El segundo apellido es demasiado largo')
    .nullish()
    .transform((value) => (value ? value : null)),
  fechaNacimiento,
  idTipoUsuario: z.coerce
    .number()
    .int('El tipo de usuario debe ser un número entero')
    .positive('Selecciona un tipo de usuario'),
  idEstadoUsuario: z.coerce
    .number()
    .int('El estado de usuario debe ser un número entero')
    .positive('Selecciona un estado de usuario'),
}

export const createAdminUserSchema = z.object({
  ...baseUserFields,
  email: z.string().trim().email('Correo electrónico inválido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
})

export const updateAdminUserSchema = z.object({
  ...baseUserFields,
  email: z.string().trim().email('Correo electrónico inválido').optional(),
  password: z
    .string()
    .min(6, 'La contraseña debe tener al menos 6 caracteres')
    .or(z.literal(''))
    .optional(),
})

export const adminUserListQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(100, 'La búsqueda no puede superar los 100 caracteres')
    .optional(),
  id_tipo_usuario: z.coerce
    .number()
    .int('El tipo de usuario debe ser un número entero')
    .positive('El tipo de usuario no es válido')
    .optional(),
  id_estado_usuario: z.coerce
    .number()
    .int('El estado de usuario debe ser un número entero')
    .positive('El estado de usuario no es válido')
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

export type CreateAdminUserInput = z.infer<typeof createAdminUserSchema>
export type UpdateAdminUserInput = z.infer<typeof updateAdminUserSchema>
export interface AdminUserListFilters {
  q?: string
  idTipoUsuario?: number
  idEstadoUsuario?: number
}

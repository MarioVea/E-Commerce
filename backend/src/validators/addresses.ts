import { z } from 'zod'

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} es demasiado largo`)
    .nullish()
    .transform((value) => (value ? value : null))

const addressFields = {
  alias: z
    .string()
    .trim()
    .min(2, 'El alias debe tener al menos 2 caracteres')
    .max(50, 'El alias es demasiado largo'),
  destinatario: z
    .string()
    .trim()
    .min(2, 'El nombre del destinatario es obligatorio')
    .max(120, 'El nombre del destinatario es demasiado largo'),
  telefono: z
    .string()
    .trim()
    .min(10, 'El teléfono debe tener al menos 10 caracteres')
    .max(20, 'El teléfono es demasiado largo')
    .regex(/^[0-9+()\s-]+$/, 'El teléfono contiene caracteres no válidos'),
  calle: z
    .string()
    .trim()
    .min(3, 'La calle es obligatoria')
    .max(150, 'La calle es demasiado larga'),
  numero: optionalText(20, 'El número'),
  colonia: optionalText(120, 'La colonia'),
  ciudad: z
    .string()
    .trim()
    .min(2, 'La ciudad es obligatoria')
    .max(100, 'La ciudad es demasiado larga'),
  provincia: optionalText(100, 'La provincia'),
  codigo_postal: z
    .string()
    .trim()
    .regex(/^\d{5}$/, 'El código postal debe tener 5 dígitos'),
  pais: z
    .string()
    .trim()
    .min(2, 'El país es obligatorio')
    .max(60, 'El país es demasiado largo'),
  referencia: optionalText(250, 'La referencia'),
  predeterminada: z.boolean(),
}

export const createAddressSchema = z.object({
  ...addressFields,
  alias: addressFields.alias.default('Principal'),
  pais: addressFields.pais.default('México'),
  predeterminada: addressFields.predeterminada.default(false),
})

export const updateAddressSchema = z
  .object(addressFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Envía al menos un campo para actualizar la dirección',
  })

export type CreateAddressInput = z.infer<typeof createAddressSchema>
export type UpdateAddressInput = z.infer<typeof updateAddressSchema>

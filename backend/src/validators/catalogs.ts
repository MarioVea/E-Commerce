import { z } from 'zod'

const requiredName = (label: string, max = 80) =>
  z
    .string()
    .trim()
    .min(2, `${label} es obligatorio`)
    .max(max, `${label} es demasiado largo`)

const tipoProductoSchema = z.object({
  nombre_tipo: requiredName('El nombre del tipo de producto'),
})

const colorSchema = z.object({
  nombre_color: requiredName('El nombre del color', 50),
})

const tallaSchema = z.object({
  clave_talla: requiredName('La clave de la talla', 20),
  nombre_talla: requiredName('El nombre de la talla', 60),
})

const proveedorSchema = z.object({
  nombre_proveedor: requiredName('El nombre del proveedor', 120),
  numero_telefono: z
    .string()
    .trim()
    .max(30, 'El teléfono es demasiado largo')
    .optional()
    .nullable(),
  direccion: z
    .string()
    .trim()
    .max(250, 'La dirección es demasiado larga')
    .optional()
    .nullable(),
  correo_electronico: z
    .string()
    .trim()
    .email('El correo electrónico no es válido')
    .max(150, 'El correo electrónico es demasiado largo')
    .optional()
    .nullable(),
  activo: z.boolean().optional(),
})

const tipoUsuarioSchema = z.object({
  nombre_tipo_usuario: requiredName('El nombre del tipo de usuario'),
})

const estadoUsuarioSchema = z.object({
  nombre_estado_usuario: requiredName('El nombre del estado de usuario'),
})

const estadoVentaSchema = z.object({
  nombre_estado: requiredName('El nombre del estado de venta'),
})

const CATALOG_SCHEMAS: Record<string, z.ZodObject<z.ZodRawShape>> = {
  'tipos-producto': tipoProductoSchema,
  colores: colorSchema,
  tallas: tallaSchema,
  proveedores: proveedorSchema,
  'tipos-usuario': tipoUsuarioSchema,
  'estados-usuario': estadoUsuarioSchema,
  'estados-venta': estadoVentaSchema,
}

/**
 * Valida el cuerpo de un catálogo. En creación se exigen los campos completos;
 * en edición se permiten actualizaciones parciales. Los catálogos sin esquema
 * específico conservan la validación genérica del servicio.
 */
export function parseCatalogPayload(
  catalog: string,
  body: unknown,
  partial: boolean,
): Record<string, unknown> {
  const schema = CATALOG_SCHEMAS[catalog]

  if (!schema) {
    return body as Record<string, unknown>
  }

  const target = partial ? schema.partial() : schema
  return target.parse(body) as Record<string, unknown>
}

import { z } from 'zod'

export const PRODUCT_ORDERS = [
  'precio_asc',
  'precio_desc',
  'novedad',
  'nombre_asc',
  'nombre_desc',
  'popularidad',
] as const

export type ProductOrder = (typeof PRODUCT_ORDERS)[number]

export const productListQuerySchema = z
  .object({
    q: z
      .string()
      .trim()
      .max(100, 'La búsqueda no puede superar los 100 caracteres')
      .optional(),
    tipo: z.string().trim().min(1, 'La categoría no es válida').optional(),
    id_tipo: z.coerce
      .number()
      .int()
      .positive('El identificador de la categoría no es válido')
      .optional(),
    marca: z.string().trim().min(1, 'La marca no es válida').optional(),
    id_marca: z.coerce
      .number()
      .int()
      .positive('El identificador de la marca no es válido')
      .optional(),
    precio_min: z.coerce.number().min(0, 'El precio mínimo no puede ser negativo').optional(),
    precio_max: z.coerce.number().min(0, 'El precio máximo no puede ser negativo').optional(),
    color: z.string().trim().min(1, 'El color no es válido').optional(),
    id_color: z.coerce
      .number()
      .int()
      .positive('El identificador del color no es válido')
      .optional(),
    talla: z.string().trim().min(1, 'La talla no es válida').optional(),
    id_talla: z.coerce
      .number()
      .int()
      .positive('El identificador de la talla no es válido')
      .optional(),
    disponible: z
      .enum(['true', 'false'])
      .transform((value) => value === 'true')
      .optional(),
    orden: z.enum(PRODUCT_ORDERS, {
      message: 'El criterio de ordenamiento no es válido',
    }).optional(),
    include_inactive: z.enum(['true', 'false']).optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.precio_min !== undefined &&
      data.precio_max !== undefined &&
      data.precio_min > data.precio_max
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['precio_min'],
        message: 'El precio mínimo no puede ser mayor que el precio máximo',
      })
    }
  })

export const variantSchema = z.object({
  id_talla: z.coerce.number().int().positive(),
  id_color: z.coerce.number().int().positive(),
  precio_compra: z.coerce.number().min(0).default(0),
  precio_venta: z.coerce.number().min(0).default(0),
  stock: z.coerce.number().int().min(0).default(0),
})

export const createProductSchema = z.object({
  nombre_producto: z.string().min(2, 'Product name is too short'),
  descripcion_producto: z.string().optional(),
  id_tipo: z.coerce.number().int().positive(),
  imagen_url: z.string().url().optional(),
  // Single-variant convenience fields (used by the admin form).
  id_talla: z.coerce.number().int().positive().optional(),
  id_color: z.coerce.number().int().positive().optional(),
  precio_compra: z.coerce.number().min(0).optional(),
  precio_venta: z.coerce.number().min(0).optional(),
  stock: z.coerce.number().int().min(0).optional(),
  variantes: z.array(variantSchema).optional(),
})

export const updateVariantSchema = z.object({
  id_producto_color: z.coerce.number().int().positive(),
  id_color: z.coerce.number().int().positive(),
  id_talla: z.coerce.number().int().positive(),
  precio_compra: z.coerce.number().min(0).default(0),
  precio_venta: z.coerce.number().min(0).default(0),
  stock: z.coerce.number().int().min(0).default(0),
})

export const updateProductSchema = z.object({
  nombre_producto: z.string().min(2).optional(),
  descripcion_producto: z.string().optional(),
  id_tipo: z.coerce.number().int().positive().optional(),
  imagen_url: z.string().url().nullable().optional(),
  activo: z.boolean().optional(),
  variante: updateVariantSchema.optional(),
})

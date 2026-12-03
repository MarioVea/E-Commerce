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

const productListBaseSchema = z.object({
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
  precio_min: z.coerce
    .number()
    .min(0, 'El precio mínimo no puede ser negativo')
    .optional(),
  precio_max: z.coerce
    .number()
    .min(0, 'El precio máximo no puede ser negativo')
    .optional(),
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
  orden: z
    .enum(PRODUCT_ORDERS, {
      message: 'El criterio de ordenamiento no es válido',
    })
    .optional(),
})

function refinePriceRange(
  data: { precio_min?: number; precio_max?: number },
  ctx: z.RefinementCtx,
): void {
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
}

export const productListQuerySchema =
  productListBaseSchema.superRefine(refinePriceRange)

export const adminProductListQuerySchema = productListBaseSchema
  .extend({
    activo: z
      .enum(['true', 'false'])
      .transform((value) => value === 'true')
      .optional(),
    include_inactive: z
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
  .superRefine(refinePriceRange)

export type AdminProductListQuery = z.infer<typeof adminProductListQuerySchema>

export const variantSchema = z.object({
  id_talla: z.coerce
    .number()
    .int()
    .positive('La talla de la variante no es válida'),
  id_color: z.coerce
    .number()
    .int()
    .positive('El color de la variante no es válido'),
  precio_compra: z.coerce
    .number()
    .min(0, 'El precio de compra no puede ser negativo')
    .default(0),
  precio_venta: z.coerce
    .number()
    .min(0, 'El precio de venta no puede ser negativo')
    .default(0),
  stock: z.coerce
    .number()
    .int('El stock debe ser un número entero')
    .min(0, 'El stock no puede ser negativo')
    .default(0),
})

export const createProductSchema = z.object({
  nombre_producto: z
    .string()
    .trim()
    .min(2, 'El nombre del producto es demasiado corto')
    .max(150, 'El nombre del producto es demasiado largo'),
  descripcion_producto: z
    .string()
    .trim()
    .max(2000, 'La descripción no puede superar los 2000 caracteres')
    .optional(),
  id_tipo: z.coerce
    .number()
    .int('La categoría debe ser un número entero')
    .positive('La categoría no es válida'),
  imagen_url: z.string().url('La URL de la imagen no es válida').optional(),
  // Single-variant convenience fields (used by the admin form).
  id_talla: z.coerce
    .number()
    .int()
    .positive('La talla no es válida')
    .optional(),
  id_color: z.coerce
    .number()
    .int()
    .positive('El color no es válido')
    .optional(),
  precio_compra: z.coerce
    .number()
    .min(0, 'El precio de compra no puede ser negativo')
    .optional(),
  precio_venta: z.coerce
    .number()
    .min(0, 'El precio de venta no puede ser negativo')
    .optional(),
  stock: z.coerce
    .number()
    .int('El stock debe ser un número entero')
    .min(0, 'El stock no puede ser negativo')
    .optional(),
  variantes: z.array(variantSchema).optional(),
})

export const updateVariantSchema = z.object({
  id_producto_color: z.coerce
    .number()
    .int()
    .positive('La variante no es válida'),
  id_color: z.coerce
    .number()
    .int()
    .positive('El color de la variante no es válido'),
  id_talla: z.coerce
    .number()
    .int()
    .positive('La talla de la variante no es válida'),
  precio_compra: z.coerce
    .number()
    .min(0, 'El precio de compra no puede ser negativo')
    .default(0),
  precio_venta: z.coerce
    .number()
    .min(0, 'El precio de venta no puede ser negativo')
    .default(0),
  stock: z.coerce
    .number()
    .int('El stock debe ser un número entero')
    .min(0, 'El stock no puede ser negativo')
    .default(0),
})

export const updateProductSchema = z.object({
  nombre_producto: z
    .string()
    .trim()
    .min(2, 'El nombre del producto es demasiado corto')
    .max(150, 'El nombre del producto es demasiado largo')
    .optional(),
  descripcion_producto: z
    .string()
    .trim()
    .max(2000, 'La descripción no puede superar los 2000 caracteres')
    .optional(),
  id_tipo: z.coerce
    .number()
    .int('La categoría debe ser un número entero')
    .positive('La categoría no es válida')
    .optional(),
  imagen_url: z
    .string()
    .url('La URL de la imagen no es válida')
    .nullable()
    .optional(),
  activo: z.boolean().optional(),
  variante: updateVariantSchema.optional(),
})

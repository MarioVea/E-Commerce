import { z } from 'zod'

const dateTimeSchema = z
  .string()
  .trim()
  .refine(
    (value) => !Number.isNaN(Date.parse(value)),
    'La fecha no tiene un formato válido',
  )

const discountTypeSchema = z.enum(['porcentaje', 'monto_fijo'], {
  message: 'El tipo de descuento no es válido',
})

const couponCodeSchema = z
  .string()
  .trim()
  .min(2, 'El código del cupón es demasiado corto')
  .max(50, 'El código del cupón es demasiado largo')
  .transform((value) => value.toUpperCase())

const couponFields = {
  codigo: couponCodeSchema,
  descripcion: z
    .string()
    .trim()
    .max(500, 'La descripción no puede superar los 500 caracteres')
    .nullable()
    .optional(),
  tipo_descuento: discountTypeSchema,
  valor: z.coerce
    .number()
    .positive('El valor del descuento debe ser mayor que cero'),
  monto_minimo: z.coerce
    .number()
    .min(0, 'El monto mínimo no puede ser negativo')
    .optional(),
  fecha_inicio: dateTimeSchema.optional(),
  fecha_fin: dateTimeSchema.nullable().optional(),
  usos_maximos: z.coerce
    .number()
    .int('Los usos máximos deben ser un número entero')
    .positive('Los usos máximos deben ser mayores que cero')
    .nullable()
    .optional(),
  activo: z.boolean().optional(),
  id_producto: z.coerce
    .number()
    .int()
    .positive('El producto no es válido')
    .nullable()
    .optional(),
  id_tipo: z.coerce
    .number()
    .int()
    .positive('La categoría no es válida')
    .nullable()
    .optional(),
}

function validateDiscount(
  data: {
    tipo_descuento?: 'porcentaje' | 'monto_fijo'
    valor?: number
    fecha_inicio?: string
    fecha_fin?: string | null
    id_producto?: number | null
    id_tipo?: number | null
  },
  ctx: z.RefinementCtx,
): void {
  if (
    data.tipo_descuento === 'porcentaje' &&
    data.valor !== undefined &&
    data.valor > 100
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['valor'],
      message: 'El porcentaje no puede ser mayor que 100',
    })
  }

  if (
    data.fecha_inicio &&
    data.fecha_fin &&
    Date.parse(data.fecha_fin) < Date.parse(data.fecha_inicio)
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['fecha_fin'],
      message: 'La fecha final no puede ser anterior a la fecha inicial',
    })
  }

  if (data.id_producto && data.id_tipo) {
    ctx.addIssue({
      code: 'custom',
      path: ['id_producto'],
      message: 'El cupón no puede aplicar a un producto y a una categoría a la vez',
    })
  }
}

export const createCouponSchema = z
  .object(couponFields)
  .superRefine(validateDiscount)

export const updateCouponSchema = z
  .object({
    ...couponFields,
    codigo: couponCodeSchema.optional(),
    tipo_descuento: discountTypeSchema.optional(),
    valor: z.coerce
      .number()
      .positive('El valor del descuento debe ser mayor que cero')
      .optional(),
  })
  .superRefine(validateDiscount)

const promotionFields = {
  nombre: z
    .string()
    .trim()
    .min(2, 'El nombre de la promoción es demasiado corto')
    .max(150, 'El nombre de la promoción es demasiado largo'),
  descripcion: z
    .string()
    .trim()
    .max(500, 'La descripción no puede superar los 500 caracteres')
    .nullable()
    .optional(),
  tipo_descuento: discountTypeSchema,
  valor: z.coerce
    .number()
    .positive('El valor del descuento debe ser mayor que cero'),
  monto_minimo: z.coerce
    .number()
    .min(0, 'El monto mínimo no puede ser negativo')
    .optional(),
  fecha_inicio: dateTimeSchema.optional(),
  fecha_fin: dateTimeSchema.nullable().optional(),
  activo: z.boolean().optional(),
  id_productos: z
    .array(
      z.coerce
        .number()
        .int()
        .positive('El identificador del producto no es válido'),
    )
    .optional(),
}

export const createPromotionSchema = z
  .object(promotionFields)
  .superRefine(validateDiscount)

export const updatePromotionSchema = z
  .object({
    ...promotionFields,
    nombre: z
      .string()
      .trim()
      .min(2, 'El nombre de la promoción es demasiado corto')
      .max(150, 'El nombre de la promoción es demasiado largo')
      .optional(),
    tipo_descuento: discountTypeSchema.optional(),
    valor: z.coerce
      .number()
      .positive('El valor del descuento debe ser mayor que cero')
      .optional(),
  })
  .superRefine(validateDiscount)

export const marketingListQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(100, 'La búsqueda no puede superar los 100 caracteres')
    .optional(),
  activo: z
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

export type CreateCouponInput = z.infer<typeof createCouponSchema>
export type UpdateCouponInput = z.infer<typeof updateCouponSchema>
export type CreatePromotionInput = z.infer<typeof createPromotionSchema>
export type UpdatePromotionInput = z.infer<typeof updatePromotionSchema>
export type MarketingListFilters = Omit<
  z.infer<typeof marketingListQuerySchema>,
  'page' | 'limit'
>

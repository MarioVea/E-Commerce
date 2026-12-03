import { supabaseAdmin } from '../config/supabase'
import { ApiError } from '../utils/http'
import type { CuponAdmin, PromocionAdmin } from '../types/domain'
import type {
  CreateCouponInput,
  CreatePromotionInput,
  MarketingListFilters,
  UpdateCouponInput,
  UpdatePromotionInput,
} from '../validators/marketing'

const COUPON_SELECT = `
  id_cupon, codigo, descripcion, tipo_descuento, valor, monto_minimo,
  fecha_inicio, fecha_fin, usos_maximos, usos_actuales, activo,
  id_producto, id_tipo, fecha_creacion,
  producto ( id_producto, nombre_producto ),
  tipo_producto ( id_tipo, nombre_tipo )
`

const PROMOTION_SELECT = `
  id_promocion, nombre, descripcion, tipo_descuento, valor, monto_minimo,
  fecha_inicio, fecha_fin, activo, fecha_creacion,
  promocion_producto ( producto ( id_producto, nombre_producto ) )
`

interface RawCoupon {
  id_cupon: number
  codigo: string
  descripcion: string | null
  tipo_descuento: 'porcentaje' | 'monto_fijo'
  valor: string | number
  monto_minimo: string | number
  fecha_inicio: string
  fecha_fin: string | null
  usos_maximos: number | null
  usos_actuales: number
  activo: boolean
  id_producto: number | null
  id_tipo: number | null
  fecha_creacion: string
  producto?: { id_producto: number; nombre_producto: string } | null
  tipo_producto?: { id_tipo: number; nombre_tipo: string } | null
}

interface RawPromotion {
  id_promocion: number
  nombre: string
  descripcion: string | null
  tipo_descuento: 'porcentaje' | 'monto_fijo'
  valor: string | number
  monto_minimo: string | number
  fecha_inicio: string
  fecha_fin: string | null
  activo: boolean
  fecha_creacion: string
  promocion_producto?: Array<{
    producto?: { id_producto: number; nombre_producto: string } | null
  }>
}

function shapeCoupon(row: RawCoupon): CuponAdmin {
  return {
    ...row,
    valor: Number(row.valor),
    monto_minimo: Number(row.monto_minimo),
    usos_maximos: row.usos_maximos === null ? null : Number(row.usos_maximos),
    usos_actuales: Number(row.usos_actuales),
  }
}

function shapePromotion(row: RawPromotion): PromocionAdmin {
  return {
    ...row,
    valor: Number(row.valor),
    monto_minimo: Number(row.monto_minimo),
    productos: (row.promocion_producto ?? [])
      .map((item) => item.producto)
      .filter(
        (product): product is { id_producto: number; nombre_producto: string } =>
          Boolean(product),
      ),
  }
}

function normalizeCode(codigo: string): string {
  return codigo.trim().toUpperCase()
}

function assertDiscountConsistency(input: {
  tipo_descuento?: 'porcentaje' | 'monto_fijo'
  valor?: number
  fecha_inicio?: string
  fecha_fin?: string | null
  id_producto?: number | null
  id_tipo?: number | null
}): void {
  if (
    input.tipo_descuento === 'porcentaje' &&
    input.valor !== undefined &&
    input.valor > 100
  ) {
    throw new ApiError(400, 'El porcentaje no puede ser mayor que 100')
  }

  if (
    input.fecha_inicio &&
    input.fecha_fin &&
    Date.parse(input.fecha_fin) < Date.parse(input.fecha_inicio)
  ) {
    throw new ApiError(
      400,
      'La fecha final no puede ser anterior a la fecha inicial',
    )
  }

  if (input.id_producto && input.id_tipo) {
    throw new ApiError(
      400,
      'El cupón no puede aplicar a un producto y a una categoría a la vez',
    )
  }
}

function mapCouponError(error: { code?: string }): ApiError {
  if (error.code === '23505') {
    return new ApiError(409, 'Ya existe un cupón con ese código')
  }

  if (error.code === '23503') {
    return new ApiError(
      400,
      'El producto o la categoría seleccionados no existen',
    )
  }

  return new ApiError(400, 'No se pudo guardar el cupón')
}

/* ------------------------------------------------------------------ */
/* Cupones                                                             */
/* ------------------------------------------------------------------ */

export async function listCoupons(
  filters: MarketingListFilters = {},
): Promise<CuponAdmin[]> {
  const { data, error } = await supabaseAdmin
    .from('cupon')
    .select(COUPON_SELECT)
    .order('fecha_creacion', { ascending: false })
    .order('id_cupon', { ascending: false })

  if (error) throw new ApiError(500, 'No se pudieron consultar los cupones')

  let coupons = ((data ?? []) as unknown as RawCoupon[]).map(shapeCoupon)
  const search = filters.q?.trim().toLowerCase()

  if (search) {
    coupons = coupons.filter(
      (coupon) =>
        coupon.codigo.toLowerCase().includes(search) ||
        (coupon.descripcion ?? '').toLowerCase().includes(search),
    )
  }

  if (filters.activo !== undefined) {
    coupons = coupons.filter((coupon) => coupon.activo === filters.activo)
  }

  return coupons
}

export async function getCouponAdmin(id: number): Promise<CuponAdmin> {
  const { data, error } = await supabaseAdmin
    .from('cupon')
    .select(COUPON_SELECT)
    .eq('id_cupon', id)
    .maybeSingle()

  if (error) throw new ApiError(500, 'No se pudo consultar el cupón')
  if (!data) throw new ApiError(404, 'Cupón no encontrado')

  return shapeCoupon(data as unknown as RawCoupon)
}

export async function createCoupon(
  input: CreateCouponInput,
): Promise<CuponAdmin> {
  assertDiscountConsistency(input)

  const { data, error } = await supabaseAdmin
    .from('cupon')
    .insert({
      codigo: normalizeCode(input.codigo),
      descripcion: input.descripcion ?? null,
      tipo_descuento: input.tipo_descuento,
      valor: input.valor,
      monto_minimo: input.monto_minimo ?? 0,
      fecha_inicio: input.fecha_inicio ?? new Date().toISOString(),
      fecha_fin: input.fecha_fin ?? null,
      usos_maximos: input.usos_maximos ?? null,
      activo: input.activo ?? true,
      id_producto: input.id_producto ?? null,
      id_tipo: input.id_tipo ?? null,
    })
    .select('id_cupon')
    .single()

  if (error) throw mapCouponError(error)

  return getCouponAdmin(Number(data.id_cupon))
}

export async function updateCoupon(
  id: number,
  input: UpdateCouponInput,
): Promise<CuponAdmin> {
  const current = await getCouponAdmin(id)
  assertDiscountConsistency({
    tipo_descuento: input.tipo_descuento ?? current.tipo_descuento,
    valor: input.valor ?? current.valor,
    fecha_inicio: input.fecha_inicio ?? current.fecha_inicio,
    fecha_fin: input.fecha_fin === undefined ? current.fecha_fin : input.fecha_fin,
    id_producto: input.id_producto === undefined ? current.id_producto : input.id_producto,
    id_tipo: input.id_tipo === undefined ? current.id_tipo : input.id_tipo,
  })

  const patch: Record<string, unknown> = {}

  if (input.codigo !== undefined) patch.codigo = normalizeCode(input.codigo)
  if (input.descripcion !== undefined) patch.descripcion = input.descripcion
  if (input.tipo_descuento !== undefined) {
    patch.tipo_descuento = input.tipo_descuento
  }
  if (input.valor !== undefined) patch.valor = input.valor
  if (input.monto_minimo !== undefined) patch.monto_minimo = input.monto_minimo
  if (input.fecha_inicio !== undefined) patch.fecha_inicio = input.fecha_inicio
  if (input.fecha_fin !== undefined) patch.fecha_fin = input.fecha_fin
  if (input.usos_maximos !== undefined) patch.usos_maximos = input.usos_maximos
  if (input.activo !== undefined) patch.activo = input.activo
  if (input.id_producto !== undefined) patch.id_producto = input.id_producto
  if (input.id_tipo !== undefined) patch.id_tipo = input.id_tipo

  if (Object.keys(patch).length === 0) {
    return current
  }

  const { error } = await supabaseAdmin
    .from('cupon')
    .update(patch)
    .eq('id_cupon', id)

  if (error) throw mapCouponError(error)

  return getCouponAdmin(id)
}

export async function deactivateCoupon(id: number): Promise<CuponAdmin> {
  const { error } = await supabaseAdmin
    .from('cupon')
    .update({ activo: false })
    .eq('id_cupon', id)

  if (error) throw new ApiError(400, 'No se pudo desactivar el cupón')

  return getCouponAdmin(id)
}

/* ------------------------------------------------------------------ */
/* Promociones                                                         */
/* ------------------------------------------------------------------ */

export async function listPromotions(
  filters: MarketingListFilters = {},
): Promise<PromocionAdmin[]> {
  const { data, error } = await supabaseAdmin
    .from('promocion')
    .select(PROMOTION_SELECT)
    .order('fecha_creacion', { ascending: false })
    .order('id_promocion', { ascending: false })

  if (error) {
    throw new ApiError(500, 'No se pudieron consultar las promociones')
  }

  let promotions = ((data ?? []) as unknown as RawPromotion[]).map(
    shapePromotion,
  )
  const search = filters.q?.trim().toLowerCase()

  if (search) {
    promotions = promotions.filter(
      (promotion) =>
        promotion.nombre.toLowerCase().includes(search) ||
        (promotion.descripcion ?? '').toLowerCase().includes(search),
    )
  }

  if (filters.activo !== undefined) {
    promotions = promotions.filter(
      (promotion) => promotion.activo === filters.activo,
    )
  }

  return promotions
}

export async function getPromotionAdmin(id: number): Promise<PromocionAdmin> {
  const { data, error } = await supabaseAdmin
    .from('promocion')
    .select(PROMOTION_SELECT)
    .eq('id_promocion', id)
    .maybeSingle()

  if (error) throw new ApiError(500, 'No se pudo consultar la promoción')
  if (!data) throw new ApiError(404, 'Promoción no encontrada')

  return shapePromotion(data as unknown as RawPromotion)
}

async function replacePromotionProducts(
  idPromocion: number,
  idProductos: number[],
): Promise<void> {
  const unique = [...new Set(idProductos)]

  const { error: deleteError } = await supabaseAdmin
    .from('promocion_producto')
    .delete()
    .eq('id_promocion', idPromocion)

  if (deleteError) {
    throw new ApiError(400, 'No se pudieron actualizar los productos de la promoción')
  }

  if (unique.length === 0) return

  const { error: insertError } = await supabaseAdmin
    .from('promocion_producto')
    .insert(
      unique.map((idProducto) => ({
        id_promocion: idPromocion,
        id_producto: idProducto,
      })),
    )

  if (insertError) {
    throw new ApiError(
      400,
      'Alguno de los productos seleccionados no existe',
    )
  }
}

export async function createPromotion(
  input: CreatePromotionInput,
): Promise<PromocionAdmin> {
  assertDiscountConsistency(input)

  const { data, error } = await supabaseAdmin
    .from('promocion')
    .insert({
      nombre: input.nombre,
      descripcion: input.descripcion ?? null,
      tipo_descuento: input.tipo_descuento,
      valor: input.valor,
      monto_minimo: input.monto_minimo ?? 0,
      fecha_inicio: input.fecha_inicio ?? new Date().toISOString(),
      fecha_fin: input.fecha_fin ?? null,
      activo: input.activo ?? true,
    })
    .select('id_promocion')
    .single()

  if (error) throw new ApiError(400, 'No se pudo crear la promoción')

  const idPromocion = Number(data.id_promocion)

  if (input.id_productos && input.id_productos.length > 0) {
    try {
      await replacePromotionProducts(idPromocion, input.id_productos)
    } catch (error) {
      await supabaseAdmin
        .from('promocion')
        .delete()
        .eq('id_promocion', idPromocion)
      throw error
    }
  }

  return getPromotionAdmin(idPromocion)
}

export async function updatePromotion(
  id: number,
  input: UpdatePromotionInput,
): Promise<PromocionAdmin> {
  const current = await getPromotionAdmin(id)
  assertDiscountConsistency({
    tipo_descuento: input.tipo_descuento ?? current.tipo_descuento,
    valor: input.valor ?? current.valor,
    fecha_inicio: input.fecha_inicio ?? current.fecha_inicio,
    fecha_fin: input.fecha_fin === undefined ? current.fecha_fin : input.fecha_fin,
  })

  const patch: Record<string, unknown> = {}

  if (input.nombre !== undefined) patch.nombre = input.nombre
  if (input.descripcion !== undefined) patch.descripcion = input.descripcion
  if (input.tipo_descuento !== undefined) {
    patch.tipo_descuento = input.tipo_descuento
  }
  if (input.valor !== undefined) patch.valor = input.valor
  if (input.monto_minimo !== undefined) patch.monto_minimo = input.monto_minimo
  if (input.fecha_inicio !== undefined) patch.fecha_inicio = input.fecha_inicio
  if (input.fecha_fin !== undefined) patch.fecha_fin = input.fecha_fin
  if (input.activo !== undefined) patch.activo = input.activo

  if (Object.keys(patch).length > 0) {
    const { error } = await supabaseAdmin
      .from('promocion')
      .update(patch)
      .eq('id_promocion', id)

    if (error) throw new ApiError(400, 'No se pudo actualizar la promoción')
  }

  if (input.id_productos !== undefined) {
    await replacePromotionProducts(id, input.id_productos)
  }

  return getPromotionAdmin(id)
}

export async function deactivatePromotion(id: number): Promise<PromocionAdmin> {
  const { error } = await supabaseAdmin
    .from('promocion')
    .update({ activo: false })
    .eq('id_promocion', id)

  if (error) throw new ApiError(400, 'No se pudo desactivar la promoción')

  return getPromotionAdmin(id)
}

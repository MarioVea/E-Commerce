import { supabaseAdmin } from '../config/supabase'
import { ApiError } from '../utils/http'
import type { PricedCartItem } from './orders'

export interface CouponRow {
  id_cupon: number
  codigo: string
  descripcion: string | null
  tipo_descuento: 'porcentaje' | 'monto_fijo'
  valor: number
  monto_minimo: number
  fecha_inicio: string
  fecha_fin: string | null
  usos_maximos: number | null
  usos_actuales: number
  activo: boolean
  id_producto: number | null
  id_tipo: number | null
}

export interface CouponApplication {
  cupon: {
    id_cupon: number
    codigo: string
    descripcion: string | null
    tipo_descuento: 'porcentaje' | 'monto_fijo'
    valor: number
  }
  subtotal: number
  descuento: number
  total: number
  monto_minimo: number
}

const roundMoney = (value: number): number => Math.round(value * 100) / 100

export function normalizeCouponCode(codigo: string): string {
  return codigo.trim().toUpperCase()
}

function assertCouponIsUsable(coupon: CouponRow): void {
  if (!coupon.activo) {
    throw new ApiError(400, 'El cupón no está activo')
  }

  const now = Date.now()
  const startsAt = new Date(coupon.fecha_inicio).getTime()

  if (Number.isFinite(startsAt) && startsAt > now) {
    throw new ApiError(400, 'El cupón aún no está vigente')
  }

  if (coupon.fecha_fin) {
    const endsAt = new Date(coupon.fecha_fin).getTime()

    if (Number.isFinite(endsAt) && endsAt < now) {
      throw new ApiError(400, 'El cupón ha expirado')
    }
  }

  if (
    coupon.usos_maximos !== null &&
    coupon.usos_actuales >= coupon.usos_maximos
  ) {
    throw new ApiError(400, 'El cupón ya no tiene usos disponibles')
  }
}

export async function findCouponByCode(codigo: string): Promise<CouponRow> {
  const normalized = normalizeCouponCode(codigo)

  const { data, error } = await supabaseAdmin
    .from('cupon')
    .select(
      `
      id_cupon, codigo, descripcion, tipo_descuento, valor, monto_minimo,
      fecha_inicio, fecha_fin, usos_maximos, usos_actuales, activo,
      id_producto, id_tipo
    `,
    )
    .eq('codigo', normalized)
    .maybeSingle()

  if (error) {
    throw new ApiError(500, 'No se pudo consultar el cupón')
  }

  if (!data) {
    throw new ApiError(400, 'El cupón no existe o no es válido')
  }

  return {
    ...(data as Omit<CouponRow, 'valor' | 'monto_minimo'>),
    valor: Number(data.valor),
    monto_minimo: Number(data.monto_minimo),
    usos_actuales: Number(data.usos_actuales),
  }
}

export function applyCoupon(
  coupon: CouponRow,
  items: PricedCartItem[],
): CouponApplication {
  assertCouponIsUsable(coupon)

  const subtotal = roundMoney(
    items.reduce((sum, item) => sum + item.subtotal, 0),
  )

  if (subtotal < coupon.monto_minimo) {
    throw new ApiError(
      400,
      `El cupón requiere una compra mínima de $${coupon.monto_minimo.toFixed(2)}`,
    )
  }

  const eligibleSubtotal = roundMoney(
    items.reduce((sum, item) => {
      if (coupon.id_producto !== null) {
        return item.id_producto === coupon.id_producto ? sum + item.subtotal : sum
      }

      if (coupon.id_tipo !== null) {
        return item.id_tipo === coupon.id_tipo ? sum + item.subtotal : sum
      }

      return sum + item.subtotal
    }, 0),
  )

  if (eligibleSubtotal <= 0) {
    throw new ApiError(400, 'El cupón no aplica a los productos del carrito')
  }

  const rawDiscount =
    coupon.tipo_descuento === 'porcentaje'
      ? (eligibleSubtotal * coupon.valor) / 100
      : coupon.valor

  const descuento = roundMoney(Math.min(rawDiscount, eligibleSubtotal, subtotal))

  return {
    cupon: {
      id_cupon: coupon.id_cupon,
      codigo: coupon.codigo,
      descripcion: coupon.descripcion,
      tipo_descuento: coupon.tipo_descuento,
      valor: coupon.valor,
    },
    subtotal,
    descuento,
    total: roundMoney(subtotal - descuento),
    monto_minimo: coupon.monto_minimo,
  }
}

export async function validateCoupon(
  codigo: string,
  items: PricedCartItem[],
): Promise<CouponApplication> {
  const coupon = await findCouponByCode(codigo)
  return applyCoupon(coupon, items)
}

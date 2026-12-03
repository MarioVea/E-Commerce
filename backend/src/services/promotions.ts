import { supabaseAdmin } from '../config/supabase'
import { ApiError } from '../utils/http'
import type { PricedCartItem } from './orders'

const roundMoney = (value: number): number => Math.round(value * 100) / 100

export interface PromotionRow {
  id_promocion: number
  nombre: string
  descripcion: string | null
  tipo_descuento: 'porcentaje' | 'monto_fijo'
  valor: number
  monto_minimo: number
  fecha_inicio: string
  fecha_fin: string | null
  activo: boolean
  productos: number[]
}

export interface PromotionApplication {
  id_promocion: number
  nombre: string
  descuento: number
  monto_minimo: number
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
  promocion_producto?: Array<{ id_producto: number }>
}

function isPromotionActive(promotion: PromotionRow, now: number): boolean {
  if (!promotion.activo) return false

  const startsAt = new Date(promotion.fecha_inicio).getTime()
  if (Number.isFinite(startsAt) && startsAt > now) return false

  if (promotion.fecha_fin) {
    const endsAt = new Date(promotion.fecha_fin).getTime()
    if (Number.isFinite(endsAt) && endsAt < now) return false
  }

  return true
}

export async function listActivePromotions(): Promise<PromotionRow[]> {
  const { data, error } = await supabaseAdmin
    .from('promocion')
    .select(
      `
      id_promocion, nombre, descripcion, tipo_descuento, valor, monto_minimo,
      fecha_inicio, fecha_fin, activo,
      promocion_producto ( id_producto )
    `,
    )
    .eq('activo', true)
    .order('id_promocion', { ascending: false })

  if (error) {
    throw new ApiError(500, 'No se pudieron consultar las promociones')
  }

  const now = Date.now()

  return ((data ?? []) as unknown as RawPromotion[])
    .map((row): PromotionRow => ({
      id_promocion: row.id_promocion,
      nombre: row.nombre,
      descripcion: row.descripcion,
      tipo_descuento: row.tipo_descuento,
      valor: Number(row.valor),
      monto_minimo: Number(row.monto_minimo),
      fecha_inicio: row.fecha_inicio,
      fecha_fin: row.fecha_fin,
      activo: row.activo,
      productos: (row.promocion_producto ?? []).map((item) =>
        Number(item.id_producto),
      ),
    }))
    .filter((promotion) => isPromotionActive(promotion, now))
}

/**
 * Picks the promotion that produces the largest discount for the cart.
 * A promotion without associated products applies to the whole cart.
 */
export function selectBestPromotion(
  promotions: PromotionRow[],
  items: PricedCartItem[],
): PromotionApplication | null {
  const subtotal = roundMoney(
    items.reduce((sum, item) => sum + item.subtotal, 0),
  )

  if (subtotal <= 0) return null

  let best: PromotionApplication | null = null

  for (const promotion of promotions) {
    if (subtotal < promotion.monto_minimo) continue

    const targets = new Set(promotion.productos)
    const eligibleSubtotal = roundMoney(
      items.reduce((sum, item) => {
        if (targets.size > 0 && !targets.has(item.id_producto)) return sum
        return sum + item.subtotal
      }, 0),
    )

    if (eligibleSubtotal <= 0) continue

    const rawDiscount =
      promotion.tipo_descuento === 'porcentaje'
        ? (eligibleSubtotal * promotion.valor) / 100
        : promotion.valor
    const descuento = roundMoney(
      Math.min(rawDiscount, eligibleSubtotal, subtotal),
    )

    if (descuento <= 0) continue
    if (best && descuento <= best.descuento) continue

    best = {
      id_promocion: promotion.id_promocion,
      nombre: promotion.nombre,
      descuento,
      monto_minimo: promotion.monto_minimo,
    }
  }

  return best
}

export async function findBestPromotion(
  items: PricedCartItem[],
): Promise<PromotionApplication | null> {
  const promotions = await listActivePromotions()
  return selectBestPromotion(promotions, items)
}

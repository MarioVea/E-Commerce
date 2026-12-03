import { supabaseAdmin } from '../config/supabase'
import { ApiError } from '../utils/http'
import type { MetodoPago } from '../types/domain'

const PAYMENT_SELECT = 'id_metodo_pago, nombre, descripcion, activo'

export async function listPaymentMethods(): Promise<MetodoPago[]> {
  const { data, error } = await supabaseAdmin
    .from('metodo_pago')
    .select(PAYMENT_SELECT)
    .eq('activo', true)
    .order('id_metodo_pago', { ascending: true })

  if (error) {
    throw new ApiError(500, 'No se pudieron consultar los métodos de pago')
  }

  return (data ?? []) as unknown as MetodoPago[]
}

export async function getPaymentMethod(
  idMetodoPago: number,
): Promise<MetodoPago> {
  const { data, error } = await supabaseAdmin
    .from('metodo_pago')
    .select(PAYMENT_SELECT)
    .eq('id_metodo_pago', idMetodoPago)
    .eq('activo', true)
    .maybeSingle()

  if (error) {
    throw new ApiError(500, 'No se pudo consultar el método de pago')
  }

  if (!data) {
    throw new ApiError(400, 'El método de pago no está disponible')
  }

  return data as unknown as MetodoPago
}

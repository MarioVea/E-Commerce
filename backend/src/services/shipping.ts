import { supabaseAdmin } from '../config/supabase'
import { ApiError } from '../utils/http'
import type { MetodoEnvio } from '../types/domain'

export async function listShippingMethods(): Promise<MetodoEnvio[]> {
  const { data, error } = await supabaseAdmin
    .from('metodo_envio')
    .select(
      'id_metodo_envio, nombre, descripcion, costo, dias_estimados, activo',
    )
    .eq('activo', true)
    .order('costo', { ascending: true })
    .order('id_metodo_envio', { ascending: true })

  if (error) {
    throw new ApiError(500, 'No se pudieron consultar los métodos de envío')
  }

  return (
    (data ?? []) as unknown as Array<MetodoEnvio & { costo: string | number }>
  ).map((method) => ({
    ...method,
    costo: Number(method.costo ?? 0),
  }))
}

export async function getShippingMethod(
  idMetodoEnvio: number,
): Promise<MetodoEnvio> {
  const { data, error } = await supabaseAdmin
    .from('metodo_envio')
    .select(
      'id_metodo_envio, nombre, descripcion, costo, dias_estimados, activo',
    )
    .eq('id_metodo_envio', idMetodoEnvio)
    .eq('activo', true)
    .maybeSingle()

  if (error) {
    throw new ApiError(500, 'No se pudo consultar el método de envío')
  }

  if (!data) {
    throw new ApiError(400, 'El método de envío no está disponible')
  }

  return {
    ...(data as Omit<MetodoEnvio, 'costo'>),
    costo: Number(data.costo ?? 0),
  }
}

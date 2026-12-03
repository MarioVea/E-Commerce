import type { User } from '@supabase/supabase-js'
import { supabaseAdmin } from '../config/supabase'
import { ApiError, safeApiError } from '../utils/http'
import { getOrCreateProfile } from './users'
import type { SolicitudSoporte } from '../types/domain'
import type {
  CreateSupportInput,
  SupportListFilters,
} from '../validators/support'

const SUPPORT_SELECT = `
  id_solicitud, id_usuario, id_venta, nombre_contacto, correo_contacto,
  asunto, mensaje, estado, respuesta, fecha_creacion, fecha_actualizacion,
  fecha_respuesta, atendido_por
`

async function assertOrderOwnership(
  orderId: number,
  idUsuario: number,
): Promise<void> {
  const { data, error } = await supabaseAdmin
    .from('venta')
    .select('id_venta')
    .eq('id_venta', orderId)
    .eq('id_usuario', idUsuario)
    .maybeSingle()

  if (error) {
    throw safeApiError(
      'support.assertOrder',
      error,
      500,
      'No se pudo consultar el pedido',
    )
  }

  if (!data) {
    throw new ApiError(403, 'El pedido indicado no pertenece a tu cuenta')
  }
}

export async function createSupportRequest(
  input: CreateSupportInput,
  user?: User,
): Promise<SolicitudSoporte> {
  let idUsuario: number | null = null

  if (user) {
    const profile = await getOrCreateProfile(user)
    idUsuario = profile.id_usuario
  }

  if (input.id_venta) {
    if (idUsuario === null) {
      throw new ApiError(
        401,
        'Inicia sesión para asociar un pedido a tu solicitud de soporte',
      )
    }

    await assertOrderOwnership(input.id_venta, idUsuario)
  }

  const { data, error } = await supabaseAdmin
    .from('solicitud_soporte')
    .insert({
      id_usuario: idUsuario,
      id_venta: input.id_venta ?? null,
      nombre_contacto: input.nombre_contacto,
      correo_contacto: input.correo_contacto,
      asunto: input.asunto,
      mensaje: input.mensaje,
    })
    .select(SUPPORT_SELECT)
    .single()

  if (error) {
    throw new ApiError(400, 'No se pudo enviar la solicitud de soporte')
  }

  return data as unknown as SolicitudSoporte
}

export async function listUserSupportRequests(
  user: User,
  filters: SupportListFilters = {},
): Promise<SolicitudSoporte[]> {
  const profile = await getOrCreateProfile(user)

  let query = supabaseAdmin
    .from('solicitud_soporte')
    .select(SUPPORT_SELECT)
    .eq('id_usuario', profile.id_usuario)
    .order('fecha_creacion', { ascending: false })

  if (filters.estado) {
    query = query.eq('estado', filters.estado)
  }

  const { data, error } = await query

  if (error) {
    throw new ApiError(500, 'No se pudieron consultar tus solicitudes de soporte')
  }

  return (data ?? []) as unknown as SolicitudSoporte[]
}

export async function listSupportRequests(
  filters: SupportListFilters = {},
): Promise<SolicitudSoporte[]> {
  let query = supabaseAdmin
    .from('solicitud_soporte')
    .select(SUPPORT_SELECT)
    .order('fecha_creacion', { ascending: false })

  if (filters.estado) {
    query = query.eq('estado', filters.estado)
  }

  const { data, error } = await query

  if (error) {
    throw new ApiError(500, 'No se pudieron consultar las solicitudes de soporte')
  }

  return (data ?? []) as unknown as SolicitudSoporte[]
}

export interface RespondSupportInput {
  respuesta: string
  estado?: SolicitudSoporte['estado']
}

export async function respondSupportRequest(
  idSolicitud: number,
  input: RespondSupportInput,
  idUsuario?: number | null,
): Promise<SolicitudSoporte> {
  const { data: current, error: currentError } = await supabaseAdmin
    .from('solicitud_soporte')
    .select('id_solicitud')
    .eq('id_solicitud', idSolicitud)
    .maybeSingle()

  if (currentError) {
    throw new ApiError(500, 'No se pudo consultar la solicitud de soporte')
  }

  if (!current) {
    throw new ApiError(404, 'Solicitud de soporte no encontrada')
  }

  const { data, error } = await supabaseAdmin
    .from('solicitud_soporte')
    .update({
      respuesta: input.respuesta,
      estado: input.estado ?? 'respondido',
      fecha_respuesta: new Date().toISOString(),
      fecha_actualizacion: new Date().toISOString(),
      atendido_por: idUsuario ?? null,
    })
    .eq('id_solicitud', idSolicitud)
    .select(SUPPORT_SELECT)
    .single()

  if (error) {
    throw new ApiError(400, 'No se pudo registrar la respuesta de soporte')
  }

  return data as unknown as SolicitudSoporte
}

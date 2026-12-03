import { supabaseAdmin } from '../config/supabase'
import { getProfileByAuthId } from './users'
import { ApiError } from '../utils/http'
import type { Direccion } from '../types/domain'
import type {
  CreateAddressInput,
  UpdateAddressInput,
} from '../validators/addresses'

const now = () => new Date().toISOString()

async function getUsuarioId(authId: string): Promise<number> {
  const profile = await getProfileByAuthId(authId)

  if (!profile) {
    throw new ApiError(404, 'Completa tu perfil antes de gestionar direcciones')
  }

  return profile.id_usuario
}

async function clearDefaultAddresses(
  idUsuario: number,
  exceptId?: number,
): Promise<void> {
  let query = supabaseAdmin
    .from('direccion')
    .update({ predeterminada: false, fecha_actualizacion: now() })
    .eq('id_usuario', idUsuario)
    .eq('activo', true)
    .eq('predeterminada', true)

  if (exceptId) {
    query = query.neq('id_direccion', exceptId)
  }

  const { error } = await query

  if (error) {
    throw new ApiError(
      500,
      'No se pudo actualizar la dirección predeterminada. Inténtalo de nuevo',
    )
  }
}

async function getAddress(idUsuario: number, idDireccion: number): Promise<Direccion> {
  const { data, error } = await supabaseAdmin
    .from('direccion')
    .select('*')
    .eq('id_direccion', idDireccion)
    .eq('id_usuario', idUsuario)
    .eq('activo', true)
    .maybeSingle()

  if (error) {
    throw new ApiError(500, 'No se pudo consultar la dirección')
  }

  if (!data) {
    throw new ApiError(404, 'Dirección no encontrada')
  }

  return data as Direccion
}

async function countActiveAddresses(idUsuario: number): Promise<number> {
  const { count, error } = await supabaseAdmin
    .from('direccion')
    .select('id_direccion', { count: 'exact', head: true })
    .eq('id_usuario', idUsuario)
    .eq('activo', true)

  if (error) {
    throw new ApiError(500, 'No se pudieron consultar las direcciones')
  }

  return count ?? 0
}

export async function listAddresses(authId: string): Promise<Direccion[]> {
  const idUsuario = await getUsuarioId(authId)

  const { data, error } = await supabaseAdmin
    .from('direccion')
    .select('*')
    .eq('id_usuario', idUsuario)
    .eq('activo', true)
    .order('predeterminada', { ascending: false })
    .order('fecha_creacion', { ascending: false })

  if (error) {
    throw new ApiError(500, 'No se pudieron consultar las direcciones')
  }

  return (data ?? []) as Direccion[]
}

export async function createAddress(
  authId: string,
  input: CreateAddressInput,
): Promise<Direccion> {
  const idUsuario = await getUsuarioId(authId)
  const isFirstAddress = (await countActiveAddresses(idUsuario)) === 0
  const predeterminada = input.predeterminada || isFirstAddress

  if (predeterminada) {
    await clearDefaultAddresses(idUsuario)
  }

  const { data, error } = await supabaseAdmin
    .from('direccion')
    .insert({
      id_usuario: idUsuario,
      alias: input.alias,
      destinatario: input.destinatario,
      telefono: input.telefono,
      calle: input.calle,
      numero: input.numero,
      colonia: input.colonia,
      ciudad: input.ciudad,
      provincia: input.provincia,
      codigo_postal: input.codigo_postal,
      pais: input.pais,
      referencia: input.referencia,
      predeterminada,
      activo: true,
    })
    .select('*')
    .single()

  if (error) {
    if (error.code === '23505') {
      throw new ApiError(
        409,
        'Ya existe una dirección predeterminada. Actualiza la dirección e inténtalo de nuevo',
      )
    }

    throw new ApiError(400, 'No se pudo crear la dirección. Revisa los datos')
  }

  return data as Direccion
}

export async function updateAddress(
  authId: string,
  idDireccion: number,
  input: UpdateAddressInput,
): Promise<Direccion> {
  const idUsuario = await getUsuarioId(authId)
  const current = await getAddress(idUsuario, idDireccion)

  const predeterminada = input.predeterminada ?? current.predeterminada

  if (input.predeterminada === true) {
    await clearDefaultAddresses(idUsuario, idDireccion)
  }

  const patch: Record<string, unknown> = {
    predeterminada,
    fecha_actualizacion: now(),
  }

  const fields = [
    'alias',
    'destinatario',
    'telefono',
    'calle',
    'numero',
    'colonia',
    'ciudad',
    'provincia',
    'codigo_postal',
    'pais',
    'referencia',
  ] as const

  for (const field of fields) {
    if (input[field] !== undefined) {
      patch[field] = input[field]
    }
  }

  const { data, error } = await supabaseAdmin
    .from('direccion')
    .update(patch)
    .eq('id_direccion', idDireccion)
    .eq('id_usuario', idUsuario)
    .eq('activo', true)
    .select('*')
    .single()

  if (error) {
    if (error.code === '23505') {
      throw new ApiError(
        409,
        'Ya existe una dirección predeterminada. Actualiza la dirección e inténtalo de nuevo',
      )
    }

    throw new ApiError(400, 'No se pudo actualizar la dirección. Revisa los datos')
  }

  return data as Direccion
}

export async function setDefaultAddress(
  authId: string,
  idDireccion: number,
): Promise<Direccion> {
  const idUsuario = await getUsuarioId(authId)
  await getAddress(idUsuario, idDireccion)
  await clearDefaultAddresses(idUsuario, idDireccion)

  const { data, error } = await supabaseAdmin
    .from('direccion')
    .update({ predeterminada: true, fecha_actualizacion: now() })
    .eq('id_direccion', idDireccion)
    .eq('id_usuario', idUsuario)
    .eq('activo', true)
    .select('*')
    .single()

  if (error) {
    throw new ApiError(
      400,
      'No se pudo marcar la dirección como predeterminada. Inténtalo de nuevo',
    )
  }

  return data as Direccion
}

export async function deleteAddress(
  authId: string,
  idDireccion: number,
): Promise<{ id_direccion: number; message: string }> {
  const idUsuario = await getUsuarioId(authId)
  const current = await getAddress(idUsuario, idDireccion)

  const { error } = await supabaseAdmin
    .from('direccion')
    .update({
      activo: false,
      predeterminada: false,
      fecha_actualizacion: now(),
    })
    .eq('id_direccion', idDireccion)
    .eq('id_usuario', idUsuario)
    .eq('activo', true)

  if (error) {
    throw new ApiError(500, 'No se pudo eliminar la dirección. Inténtalo de nuevo')
  }

  if (current.predeterminada) {
    const { data: nextAddress } = await supabaseAdmin
      .from('direccion')
      .select('id_direccion')
      .eq('id_usuario', idUsuario)
      .eq('activo', true)
      .order('fecha_creacion', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (nextAddress) {
      await supabaseAdmin
        .from('direccion')
        .update({ predeterminada: true, fecha_actualizacion: now() })
        .eq('id_direccion', nextAddress.id_direccion)
        .eq('id_usuario', idUsuario)
        .eq('activo', true)
    }
  }

  return {
    id_direccion: idDireccion,
    message: 'Dirección eliminada correctamente',
  }
}

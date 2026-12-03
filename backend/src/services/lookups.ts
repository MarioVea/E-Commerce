import { supabaseAdmin } from '../config/supabase'
import { ApiError, safeApiError } from '../utils/http'

/**
 * Resolves the numeric primary key of a catalog row from a human-readable value.
 * Example: table `tipo_usuario`, id column `id_tipo_usuario`, name column
 * `nombre_tipo_usuario`, value `Cliente` → 1.
 */
export async function getIdByValue(
  table: string,
  idColumn: string,
  nameColumn: string,
  value: string,
  notFoundStatus = 400,
): Promise<number> {
  const { data, error } = await supabaseAdmin
    .from(table)
    .select(`${idColumn}, ${nameColumn}`)
    .eq(nameColumn, value)
    .limit(1)
    .maybeSingle()

  if (error) {
    throw safeApiError(
      'lookups.getIdByValue',
      error,
      500,
      'No se pudo consultar el catálogo',
    )
  }

  if (!data) {
    throw new ApiError(
      notFoundStatus,
      notFoundStatus === 400
        ? 'El filtro de catálogo no es válido'
        : 'La configuración del catálogo está incompleta',
    )
  }

  return Number((data as unknown as Record<string, unknown>)[idColumn])
}

export const lookups = {
  tipoCliente: () =>
    getIdByValue('tipo_usuario', 'id_tipo_usuario', 'nombre_tipo_usuario', 'Cliente', 500),
  tipoAdministrador: () =>
    getIdByValue(
      'tipo_usuario',
      'id_tipo_usuario',
      'nombre_tipo_usuario',
      'Administrador',
      500,
    ),
  estadoActivo: () =>
    getIdByValue(
      'estado_usuario',
      'id_estado_usuario',
      'nombre_estado_usuario',
      'Activo',
      500,
    ),
  estadoVenta: (nombre: string) =>
    getIdByValue('estado_venta', 'id_estado', 'nombre_estado', nombre, 500),
  tipoGorra: () =>
    getIdByValue('tipo_producto', 'id_tipo', 'nombre_tipo', 'Gorra', 500),
  tallaUnica: () =>
    getIdByValue('talla', 'id_talla', 'clave_talla', 'UNICA', 500),
}

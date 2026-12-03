import { supabaseAdmin } from '../config/supabase'
import { ApiError, safeApiError } from '../utils/http'
import type { InventarioAdminItem } from '../types/domain'
import type {
  InventoryListQuery,
  UpdateInventoryInput,
} from '../validators/inventory'

const INVENTORY_SELECT = `
  id_inventario, id_producto_color, id_proveedor, stock, minimo,
  producto_color (
    id_producto_color, disponible, id_color,
    producto ( id_producto, nombre_producto, imagen_url ),
    color ( nombre_color ),
    producto_talla ( talla ( clave_talla, nombre_talla ) )
  )
`

interface RawInventoryRow {
  id_inventario: number
  id_producto_color: number
  id_proveedor: number
  stock: number | string
  minimo: number | string
  producto_color?: {
    id_producto_color: number
    disponible: boolean
    producto?: {
      id_producto: number
      nombre_producto: string
      imagen_url: string | null
    } | null
    color?: { nombre_color: string } | null
    producto_talla?: {
      talla?: { clave_talla: string; nombre_talla: string } | null
    } | null
  } | null
}

function shapeInventory(row: RawInventoryRow): InventarioAdminItem {
  const stock = Number(row.stock ?? 0)
  const minimo = Number(row.minimo ?? 0)
  const variant = row.producto_color
  const talla = variant?.producto_talla?.talla

  return {
    id_inventario: row.id_inventario,
    id_producto_color: row.id_producto_color,
    id_proveedor: row.id_proveedor,
    stock,
    minimo,
    bajo_minimo: stock <= minimo,
    agotado: stock === 0,
    disponible: variant?.disponible ?? false,
    producto: variant?.producto ?? null,
    color: variant?.color?.nombre_color ?? null,
    talla: talla ? talla.clave_talla || talla.nombre_talla : null,
  }
}

export type InventoryFilters = Omit<InventoryListQuery, 'page' | 'limit'>

export async function listInventory(
  filters: InventoryFilters,
): Promise<InventarioAdminItem[]> {
  const { data, error } = await supabaseAdmin
    .from('inventario')
    .select(INVENTORY_SELECT)
    .order('id_inventario')

  if (error) {
    throw new ApiError(500, 'No se pudo consultar el inventario')
  }

  let items = ((data ?? []) as unknown as RawInventoryRow[]).map(shapeInventory)
  const search = filters.q?.trim().toLowerCase()

  if (search) {
    items = items.filter((item) =>
      (item.producto?.nombre_producto ?? '').toLowerCase().includes(search),
    )
  }

  if (filters.id_producto) {
    items = items.filter(
      (item) => item.producto?.id_producto === filters.id_producto,
    )
  }

  if (filters.id_proveedor) {
    items = items.filter(
      (item) => item.id_proveedor === filters.id_proveedor,
    )
  }

  if (filters.bajo_minimo !== undefined) {
    items = items.filter((item) => item.bajo_minimo === filters.bajo_minimo)
  }

  if (filters.agotado !== undefined) {
    items = items.filter((item) => item.agotado === filters.agotado)
  }

  return items
}

export async function getInventoryItem(
  idInventario: number,
): Promise<InventarioAdminItem> {
  const { data, error } = await supabaseAdmin
    .from('inventario')
    .select(INVENTORY_SELECT)
    .eq('id_inventario', idInventario)
    .maybeSingle()

  if (error) {
    throw new ApiError(500, 'No se pudo consultar el inventario')
  }

  if (!data) {
    throw new ApiError(404, 'Registro de inventario no encontrado')
  }

  return shapeInventory(data as unknown as RawInventoryRow)
}

export async function updateInventoryItem(
  idInventario: number,
  input: UpdateInventoryInput,
): Promise<InventarioAdminItem> {
  const patch: Record<string, number> = {}

  if (input.stock !== undefined) patch.stock = input.stock
  if (input.minimo !== undefined) patch.minimo = input.minimo

  const { data, error } = await supabaseAdmin
    .from('inventario')
    .update(patch)
    .eq('id_inventario', idInventario)
    .select('id_inventario')
    .maybeSingle()

  if (error) {
    throw new ApiError(400, 'No se pudo actualizar el inventario')
  }

  if (!data) {
    throw new ApiError(404, 'Registro de inventario no encontrado')
  }

  return getInventoryItem(idInventario)
}

export async function getOrCreateDemoProvider(): Promise<number> {
  const { data, error } = await supabaseAdmin
    .from('proveedor')
    .select('id_proveedor')
    .eq('nombre_proveedor', 'Proveedor Demo')
    .limit(1)
    .maybeSingle()

  if (error) {
    throw safeApiError(
      'inventory.list',
      error,
      500,
      'No se pudo consultar el inventario',
    )
  }
  if (data) return Number(data.id_proveedor)

  const { data: created, error: createError } = await supabaseAdmin
    .from('proveedor')
    .insert({ nombre_proveedor: 'Proveedor Demo' })
    .select('id_proveedor')
    .single()

  if (createError) {
    throw safeApiError(
      'inventory.save',
      createError,
      400,
      'No se pudo guardar el inventario. Revisa los datos',
    )
  }
  return Number(created.id_proveedor)
}

// El stock de los pedidos se ajusta exclusivamente mediante los triggers de
// base de datos (RF-38) para mantener atomicidad y evitar dobles descuentos.

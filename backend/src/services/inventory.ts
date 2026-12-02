import { supabaseAdmin } from '../config/supabase'
import { ApiError } from '../utils/http'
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

  if (error) throw new ApiError(500, error.message)
  if (data) return Number(data.id_proveedor)

  const { data: created, error: createError } = await supabaseAdmin
    .from('proveedor')
    .insert({ nombre_proveedor: 'Proveedor Demo' })
    .select('id_proveedor')
    .single()

  if (createError) throw new ApiError(400, createError.message)
  return Number(created.id_proveedor)
}

export async function decrementStock(
  idProductoColor: number,
  cantidad: number,
): Promise<void> {
  const { data: rows, error } = await supabaseAdmin
    .from('inventario')
    .select('id_inventario, stock')
    .eq('id_producto_color', idProductoColor)
    .order('stock', { ascending: false })

  if (error) throw new ApiError(500, error.message)

  let remaining = cantidad

  for (const row of rows ?? []) {
    if (remaining <= 0) break
    const available = Number(row.stock)
    if (available <= 0) continue

    const take = Math.min(available, remaining)
    const { error: updateError } = await supabaseAdmin
      .from('inventario')
      .update({ stock: available - take })
      .eq('id_inventario', row.id_inventario)

    if (updateError) throw new ApiError(500, updateError.message)
    remaining -= take
  }

  if (remaining > 0) {
    throw new ApiError(400, 'Insufficient stock')
  }
}

export async function incrementStock(
  idProductoColor: number,
  cantidad: number,
): Promise<void> {
  const { data: rows, error } = await supabaseAdmin
    .from('inventario')
    .select('id_inventario, stock')
    .eq('id_producto_color', idProductoColor)
    .order('stock', { ascending: false })
    .limit(1)

  if (error) throw new ApiError(500, error.message)

  if (rows && rows.length > 0) {
    const row = rows[0]
    const { error: updateError } = await supabaseAdmin
      .from('inventario')
      .update({ stock: Number(row.stock) + cantidad })
      .eq('id_inventario', row.id_inventario)

    if (updateError) throw new ApiError(500, updateError.message)
    return
  }

  const provider = await getOrCreateDemoProvider()
  const { error: insertError } = await supabaseAdmin.from('inventario').insert({
    id_producto_color: idProductoColor,
    id_proveedor: provider,
    stock: cantidad,
    minimo: 0,
  })

  if (insertError) throw new ApiError(500, insertError.message)
}

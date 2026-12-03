import { supabaseAdmin } from '../config/supabase'
import { ApiError } from '../utils/http'
import { getProfileByAuthId } from './users'
import { getProductsByIds } from './products'
import type { WishlistItemResponse } from '../types/domain'

interface WishlistRow {
  id_producto: number
  fecha_agregado: string
}

async function getUsuarioId(authId: string): Promise<number> {
  const profile = await getProfileByAuthId(authId)

  if (!profile) {
    throw new ApiError(
      404,
      'Completa tu perfil antes de gestionar tu lista de deseos',
    )
  }

  return profile.id_usuario
}

async function assertActiveProduct(productId: number): Promise<void> {
  const { data, error } = await supabaseAdmin
    .from('producto')
    .select('id_producto')
    .eq('id_producto', productId)
    .eq('activo', true)
    .maybeSingle()

  if (error) {
    throw new ApiError(500, 'No se pudo consultar el producto')
  }

  if (!data) {
    throw new ApiError(404, 'Producto no encontrado')
  }
}

async function buildItem(
  productId: number,
  fechaAgregado: string,
): Promise<WishlistItemResponse> {
  const [product] = await getProductsByIds([productId])

  if (!product) {
    throw new ApiError(404, 'Producto no encontrado')
  }

  return { ...product, fecha_agregado: fechaAgregado }
}

async function getWishlistRow(
  idUsuario: number,
  productId: number,
): Promise<WishlistRow | null> {
  const { data, error } = await supabaseAdmin
    .from('lista_deseos')
    .select('id_producto, fecha_agregado')
    .eq('id_usuario', idUsuario)
    .eq('id_producto', productId)
    .maybeSingle()

  if (error) {
    throw new ApiError(500, 'No se pudo consultar la lista de deseos')
  }

  return data as WishlistRow | null
}

export async function listWishlist(authId: string): Promise<WishlistItemResponse[]> {
  const idUsuario = await getUsuarioId(authId)

  const { data, error } = await supabaseAdmin
    .from('lista_deseos')
    .select('id_producto, fecha_agregado')
    .eq('id_usuario', idUsuario)
    .order('fecha_agregado', { ascending: false })

  if (error) {
    throw new ApiError(500, 'No se pudo consultar la lista de deseos')
  }

  const rows = (data ?? []) as WishlistRow[]
  const products = await getProductsByIds(rows.map((row) => row.id_producto))
  const productMap = new Map(products.map((product) => [product.id_producto, product]))

  return rows.flatMap((row) => {
    const product = productMap.get(row.id_producto)
    return product ? [{ ...product, fecha_agregado: row.fecha_agregado }] : []
  })
}

export async function addWishlistItem(
  authId: string,
  productId: number,
): Promise<{ item: WishlistItemResponse; created: boolean }> {
  const idUsuario = await getUsuarioId(authId)
  await assertActiveProduct(productId)

  const existing = await getWishlistRow(idUsuario, productId)

  if (existing) {
    return {
      item: await buildItem(productId, existing.fecha_agregado),
      created: false,
    }
  }

  const { data, error } = await supabaseAdmin
    .from('lista_deseos')
    .insert({ id_usuario: idUsuario, id_producto: productId })
    .select('id_producto, fecha_agregado')
    .single()

  if (error) {
    if (error.code === '23505') {
      const duplicate = await getWishlistRow(idUsuario, productId)

      if (duplicate) {
        return {
          item: await buildItem(productId, duplicate.fecha_agregado),
          created: false,
        }
      }
    }

    throw new ApiError(400, 'No se pudo agregar el producto a la lista de deseos')
  }

  return {
    item: await buildItem(productId, data.fecha_agregado),
    created: true,
  }
}

export async function removeWishlistItem(
  authId: string,
  productId: number,
): Promise<{ id_producto: number; message: string }> {
  const idUsuario = await getUsuarioId(authId)

  const { data, error } = await supabaseAdmin
    .from('lista_deseos')
    .delete()
    .eq('id_usuario', idUsuario)
    .eq('id_producto', productId)
    .select('id_producto')
    .maybeSingle()

  if (error) {
    throw new ApiError(400, 'No se pudo quitar el producto de la lista de deseos')
  }

  if (!data) {
    throw new ApiError(404, 'El producto no está en tu lista de deseos')
  }

  return {
    id_producto: productId,
    message: 'Producto eliminado de la lista de deseos',
  }
}

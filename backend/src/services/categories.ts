import { supabaseAdmin } from '../config/supabase'
import { ApiError } from '../utils/http'
import type { CategoryResponse } from '../types/domain'

interface CategoryRow {
  id_tipo: number
  nombre_tipo: string
}

export async function listCategories(): Promise<CategoryResponse[]> {
  const [categoriesResult, productsResult] = await Promise.all([
    supabaseAdmin
      .from('tipo_producto')
      .select('id_tipo, nombre_tipo')
      .order('nombre_tipo', { ascending: true }),
    supabaseAdmin.from('producto').select('id_tipo').eq('activo', true),
  ])

  if (categoriesResult.error) {
    throw new ApiError(500, 'No se pudieron consultar las categorías')
  }

  if (productsResult.error) {
    throw new ApiError(500, 'No se pudieron contar los productos por categoría')
  }

  const counts = new Map<number, number>()

  for (const product of productsResult.data ?? []) {
    counts.set(product.id_tipo, (counts.get(product.id_tipo) ?? 0) + 1)
  }

  return ((categoriesResult.data ?? []) as CategoryRow[]).map((category) => ({
    id_tipo: category.id_tipo,
    nombre_tipo: category.nombre_tipo,
    total_productos: counts.get(category.id_tipo) ?? 0,
  }))
}

export async function getCategory(idTipo: number): Promise<CategoryResponse> {
  const [categoryResult, productsResult] = await Promise.all([
    supabaseAdmin
      .from('tipo_producto')
      .select('id_tipo, nombre_tipo')
      .eq('id_tipo', idTipo)
      .maybeSingle(),
    supabaseAdmin
      .from('producto')
      .select('id_producto', { count: 'exact', head: true })
      .eq('id_tipo', idTipo)
      .eq('activo', true),
  ])

  if (categoryResult.error) {
    throw new ApiError(500, 'No se pudo consultar la categoría')
  }

  if (!categoryResult.data) {
    throw new ApiError(404, 'Categoría no encontrada')
  }

  if (productsResult.error) {
    throw new ApiError(500, 'No se pudieron contar los productos de la categoría')
  }

  return {
    id_tipo: categoryResult.data.id_tipo,
    nombre_tipo: categoryResult.data.nombre_tipo,
    total_productos: productsResult.count ?? 0,
  }
}

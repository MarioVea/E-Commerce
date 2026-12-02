import { supabaseAdmin } from '../config/supabase'
import { ApiError } from '../utils/http'
import type { BrandResponse } from '../types/domain'

interface BrandRow {
  id_marca: number
  nombre_marca: string
}

export async function listBrands(): Promise<BrandResponse[]> {
  const [brandsResult, productsResult] = await Promise.all([
    supabaseAdmin
      .from('marca')
      .select('id_marca, nombre_marca')
      .eq('activo', true)
      .order('nombre_marca', { ascending: true }),
    supabaseAdmin
      .from('producto')
      .select('id_marca')
      .eq('activo', true)
      .not('id_marca', 'is', null),
  ])

  if (brandsResult.error) {
    throw new ApiError(500, 'No se pudieron consultar las marcas')
  }

  if (productsResult.error) {
    throw new ApiError(500, 'No se pudieron contar los productos por marca')
  }

  const counts = new Map<number, number>()

  for (const product of productsResult.data ?? []) {
    if (product.id_marca !== null) {
      counts.set(product.id_marca, (counts.get(product.id_marca) ?? 0) + 1)
    }
  }

  return ((brandsResult.data ?? []) as BrandRow[]).map((brand) => ({
    id_marca: brand.id_marca,
    nombre_marca: brand.nombre_marca,
    total_productos: counts.get(brand.id_marca) ?? 0,
  }))
}

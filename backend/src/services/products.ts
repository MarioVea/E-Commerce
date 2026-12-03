import { supabaseAdmin } from '../config/supabase'
import { ApiError, safeApiError } from '../utils/http'
import type { Producto, ProductResponse } from '../types/domain'
import { getIdByValue, lookups } from './lookups'
import { getOrCreateDemoProvider } from './inventory'
import { getReviewSummary, getReviewSummaries } from './reviews'
import type { ProductOrder } from '../validators/products'

const PRODUCT_SELECT = `
  id_producto, id_tipo, id_marca, nombre_producto, descripcion_producto, imagen_url, activo,
  tipo_producto ( id_tipo, nombre_tipo ),
  marca ( id_marca, nombre_marca ),
  producto_color (
    id_producto_color, id_producto_talla, id_color, id_producto, disponible,
    precio_compra, precio_venta, margen_ganancia,
    color ( id_color, nombre_color ),
    producto_talla ( id_producto_talla, id_talla, talla ( id_talla, clave_talla, nombre_talla ) ),
    inventario ( id_inventario, id_producto_color, id_proveedor, stock, minimo )
  )
`

/** Profit margin as a percentage of the sale price: (venta - compra) / venta * 100. */
export function calculateMarginPercentage(
  precioCompra: number,
  precioVenta: number,
): number {
  if (precioVenta <= 0) return 0
  return Number((((precioVenta - precioCompra) / precioVenta) * 100).toFixed(2))
}

function shapeProduct(
  product: Producto,
  includeCost = false,
): ProductResponse {
  const variantes = (product.producto_color ?? []).map((variant) => ({
    id_producto_color: variant.id_producto_color,
    id_color: variant.id_color,
    id_talla: variant.producto_talla?.id_talla ?? 0,
    color: variant.color?.nombre_color ?? null,
    talla: variant.producto_talla?.talla?.clave_talla ?? null,
    ...(includeCost
      ? {
          precio_compra: Number(variant.precio_compra),
          margen_ganancia: Number(variant.margen_ganancia),
        }
      : {}),
    precio_venta: Number(variant.precio_venta),
    stock: (variant.inventario ?? []).reduce((sum, row) => sum + Number(row.stock), 0),
    disponible: variant.disponible,
  }))

  const prices = variantes.map((variant) => variant.precio_venta).filter((price) => price > 0)
  const stock = variantes.reduce((sum, variant) => sum + variant.stock, 0)
  const priceMin = prices.length ? Math.min(...prices) : 0
  const priceMax = prices.length ? Math.max(...prices) : 0
  const galeria = product.imagen_url ? [product.imagen_url] : []

  return {
    id_producto: product.id_producto,
    nombre_producto: product.nombre_producto,
    descripcion_producto: product.descripcion_producto,
    imagen_url: product.imagen_url,
    galeria,
    activo: product.activo,
    tipo: product.tipo_producto?.nombre_tipo ?? null,
    id_tipo: product.id_tipo,
    marca: product.marca?.nombre_marca ?? null,
    id_marca: product.id_marca ?? null,
    precio: priceMin,
    precio_min: priceMin,
    precio_max: priceMax,
    stock,
    disponible: variantes.some((variant) => variant.disponible && variant.stock > 0),
    calificacion_promedio: 0,
    total_resenas: 0,
    variantes,
  }
}

export interface ProductListParams {
  q?: string
  tipo?: string
  idTipo?: number
  includeInactive?: boolean
  marca?: string
  idMarca?: number
  precioMin?: number
  precioMax?: number
  color?: string
  idColor?: number
  talla?: string
  idTalla?: number
  disponible?: boolean
  activo?: boolean
  orden?: ProductOrder
  /** Incluye precio de compra y margen; solo para respuestas administrativas. */
  includeCost?: boolean
}

function matchesProductFilters(
  product: ProductResponse,
  params: ProductListParams,
): boolean {
  if (params.precioMin !== undefined && product.precio < params.precioMin) {
    return false
  }

  if (params.precioMax !== undefined && product.precio > params.precioMax) {
    return false
  }

  if (params.idColor !== undefined) {
    if (!product.variantes.some((variant) => variant.id_color === params.idColor)) {
      return false
    }
  }

  if (params.color) {
    const color = params.color.trim().toLowerCase()
    if (
      !product.variantes.some(
        (variant) => variant.color?.trim().toLowerCase() === color,
      )
    ) {
      return false
    }
  }

  if (params.idTalla !== undefined) {
    if (!product.variantes.some((variant) => variant.id_talla === params.idTalla)) {
      return false
    }
  }

  if (params.talla) {
    const talla = params.talla.trim().toLowerCase()
    if (
      !product.variantes.some(
        (variant) => variant.talla?.trim().toLowerCase() === talla,
      )
    ) {
      return false
    }
  }

  if (params.disponible !== undefined) {
    const hasStock = product.variantes.some(
      (variant) => variant.disponible && variant.stock > 0,
    )

    if (hasStock !== params.disponible) {
      return false
    }
  }

  return true
}

interface PopularityInfo {
  unidadesVendidas: number
  calificacionPromedio: number
}

async function getPopularityMap(): Promise<Map<number, PopularityInfo>> {
  const { data, error } = await supabaseAdmin
    .from('vw_producto_popularidad')
    .select('id_producto, unidades_vendidas, calificacion_promedio')

  if (error) {
    throw new ApiError(500, 'No se pudo consultar la popularidad de los productos')
  }

  const popularity = new Map<number, PopularityInfo>()

  for (const row of data ?? []) {
    popularity.set(Number(row.id_producto), {
      unidadesVendidas: Number(row.unidades_vendidas ?? 0),
      calificacionPromedio: Number(row.calificacion_promedio ?? 0),
    })
  }

  return popularity
}

function sortProducts(
  products: ProductResponse[],
  orden: ProductOrder,
  popularity?: Map<number, PopularityInfo>,
): ProductResponse[] {
  const sorted = [...products]

  sorted.sort((a, b) => {
    switch (orden) {
      case 'precio_asc': {
        const priceA = a.precio > 0 ? a.precio : Number.POSITIVE_INFINITY
        const priceB = b.precio > 0 ? b.precio : Number.POSITIVE_INFINITY
        return priceA - priceB || a.id_producto - b.id_producto
      }
      case 'precio_desc': {
        const priceA = a.precio > 0 ? a.precio : Number.NEGATIVE_INFINITY
        const priceB = b.precio > 0 ? b.precio : Number.NEGATIVE_INFINITY
        return priceB - priceA || a.id_producto - b.id_producto
      }
      case 'novedad':
        return b.id_producto - a.id_producto
      case 'nombre_asc':
        return (
          a.nombre_producto.localeCompare(b.nombre_producto, 'es', {
            sensitivity: 'base',
          }) || a.id_producto - b.id_producto
        )
      case 'nombre_desc':
        return (
          b.nombre_producto.localeCompare(a.nombre_producto, 'es', {
            sensitivity: 'base',
          }) || a.id_producto - b.id_producto
        )
      case 'popularidad': {
        const infoA = popularity?.get(a.id_producto)
        const infoB = popularity?.get(b.id_producto)
        return (
          (infoB?.unidadesVendidas ?? 0) - (infoA?.unidadesVendidas ?? 0) ||
          (infoB?.calificacionPromedio ?? 0) - (infoA?.calificacionPromedio ?? 0) ||
          b.id_producto - a.id_producto
        )
      }
      default:
        return a.id_producto - b.id_producto
    }
  })

  return sorted
}

export async function listProducts(
  params: ProductListParams,
): Promise<ProductResponse[]> {
  let query = supabaseAdmin
    .from('producto')
    .select(PRODUCT_SELECT)
    .order('id_producto', { ascending: true })

  if (params.activo !== undefined) {
    query = query.eq('activo', params.activo)
  } else if (!params.includeInactive) {
    query = query.eq('activo', true)
  }

  if (params.idTipo) {
    query = query.eq('id_tipo', params.idTipo)
  } else if (params.tipo) {
    const tipoId = await getIdByValue(
      'tipo_producto',
      'id_tipo',
      'nombre_tipo',
      params.tipo,
    )
    query = query.eq('id_tipo', tipoId)
  }

  if (params.idMarca) {
    query = query.eq('id_marca', params.idMarca)
  } else if (params.marca) {
    const { data: brand, error: brandError } = await supabaseAdmin
      .from('marca')
      .select('id_marca')
      .eq('nombre_marca', params.marca)
      .eq('activo', true)
      .maybeSingle()

    if (brandError) {
      throw new ApiError(500, 'No se pudo consultar la marca')
    }

    if (!brand) return []

    query = query.eq('id_marca', brand.id_marca)
  }

  const searchTerm = normalizeSearchTerm(params.q)

  if (params.q?.trim()) {
    if (!searchTerm) return []

    query = query.or(
      `nombre_producto.ilike.%${searchTerm}%,descripcion_producto.ilike.%${searchTerm}%`,
    )
  }

  const { data, error } = await query
  if (error) {
    throw safeApiError(
      'products.list',
      error,
      500,
      'No se pudieron consultar los productos',
    )
  }

  const filtered = ((data ?? []) as unknown as Producto[])
    .map((product) => shapeProduct(product, params.includeCost ?? false))
    .filter((product) => matchesProductFilters(product, params))

  const summaries = await getReviewSummaries(
    filtered.map((product) => product.id_producto),
  )
  const withReviews = filtered.map((product) => ({
    ...product,
    ...summaries.get(product.id_producto),
  }))

  if (!params.orden) {
    return withReviews
  }

  const popularity =
    params.orden === 'popularidad' ? await getPopularityMap() : undefined

  return sortProducts(withReviews, params.orden, popularity)
}

/**
 * Cleans a user search term before it is used inside a PostgREST `or` filter.
 * Removes wildcard and filter separators so the term cannot alter the query.
 */
export function normalizeSearchTerm(value?: string): string | undefined {
  if (!value) return undefined

  const term = value
    .normalize('NFC')
    .replace(/[%_,()"'\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100)

  return term || undefined
}

export async function getProduct(
  id: number,
  includeInactive = false,
  includeCost = false,
): Promise<ProductResponse> {
  let query = supabaseAdmin
    .from('producto')
    .select(PRODUCT_SELECT)
    .eq('id_producto', id)

  if (!includeInactive) {
    query = query.eq('activo', true)
  }

  const { data, error } = await query.maybeSingle()

  if (error) {
    throw safeApiError(
      'products.get',
      error,
      500,
      'No se pudo consultar el producto',
    )
  }
  if (!data) throw new ApiError(404, 'Producto no encontrado')

  const product = shapeProduct(data as unknown as Producto, includeCost)
  const resumen = await getReviewSummary(id)

  return { ...product, ...resumen }
}

export async function getProductsByIds(
  ids: number[],
  includeInactive = false,
  includeCost = false,
): Promise<ProductResponse[]> {
  if (ids.length === 0) return []

  let query = supabaseAdmin
    .from('producto')
    .select(PRODUCT_SELECT)
    .in('id_producto', ids)

  if (!includeInactive) {
    query = query.eq('activo', true)
  }

  const { data, error } = await query
  if (error) {
    throw safeApiError(
      'products.getByIds',
      error,
      500,
      'No se pudieron consultar los productos',
    )
  }

  const products = ((data ?? []) as unknown as Producto[]).map((product) =>
    shapeProduct(product, includeCost),
  )
  const summaries = await getReviewSummaries(
    products.map((product) => product.id_producto),
  )

  return products.map((product) => ({
    ...product,
    ...summaries.get(product.id_producto),
  }))
}

export interface CreateProductInput {
  nombre_producto: string
  descripcion_producto?: string
  id_tipo: number
  imagen_url?: string
  id_talla?: number
  id_color?: number
  precio_compra?: number
  precio_venta?: number
  stock?: number
  variantes?: {
    id_talla: number
    id_color: number
    precio_compra: number
    precio_venta: number
    stock: number
  }[]
}

export async function createProduct(input: CreateProductInput): Promise<ProductResponse> {
  const { data: product, error } = await supabaseAdmin
    .from('producto')
    .insert({
      id_tipo: input.id_tipo,
      nombre_producto: input.nombre_producto,
      descripcion_producto: input.descripcion_producto ?? null,
      imagen_url: input.imagen_url ?? null,
    })
    .select('id_producto')
    .single()

  if (error) {
    throw safeApiError(
      'products.create',
      error,
      400,
      'No se pudo crear el producto. Revisa los datos',
    )
  }

  const variants =
    input.variantes && input.variantes.length > 0
      ? input.variantes
      : [
          {
            id_talla: input.id_talla ?? (await lookups.tallaUnica()),
            id_color: input.id_color ?? 1,
            precio_compra: input.precio_compra ?? 0,
            precio_venta: input.precio_venta ?? 0,
            stock: input.stock ?? 0,
          },
        ]

  const provider = await getOrCreateDemoProvider()

  for (const variant of variants) {
    let productoColorId: number | undefined

    const { data: existingTalla } = await supabaseAdmin
      .from('producto_talla')
      .select('id_producto_talla')
      .eq('id_producto', product.id_producto)
      .eq('id_talla', variant.id_talla)
      .maybeSingle()

    let productoTallaId = existingTalla?.id_producto_talla

    if (!productoTallaId) {
      const { data: createdTalla, error: tallaError } = await supabaseAdmin
        .from('producto_talla')
        .insert({ id_producto: product.id_producto, id_talla: variant.id_talla })
        .select('id_producto_talla')
        .single()

      if (tallaError) {
        throw safeApiError(
          'products.create.talla',
          tallaError,
          400,
          'No se pudo guardar la talla del producto',
        )
      }
      productoTallaId = createdTalla.id_producto_talla
    }

    const { data: createdColor, error: colorError } = await supabaseAdmin
      .from('producto_color')
      .insert({
        id_producto_talla: productoTallaId,
        id_color: variant.id_color,
        id_producto: product.id_producto,
        disponible: true,
        precio_compra: variant.precio_compra,
        precio_venta: variant.precio_venta,
        margen_ganancia: calculateMarginPercentage(
          variant.precio_compra,
          variant.precio_venta,
        ),
      })
      .select('id_producto_color')
      .single()

    if (colorError) {
      throw safeApiError(
        'products.create.color',
        colorError,
        400,
        'No se pudo guardar el color del producto',
      )
    }
    productoColorId = createdColor.id_producto_color

    if (variant.stock > 0) {
      const { error: inventoryError } = await supabaseAdmin.from('inventario').insert({
        id_producto_color: productoColorId,
        id_proveedor: provider,
        stock: variant.stock,
        minimo: 0,
      })

      if (inventoryError) {
        throw safeApiError(
          'products.create.inventory',
          inventoryError,
          400,
          'No se pudo guardar el inventario del producto',
        )
      }
    }
  }

  return getProduct(Number(product.id_producto), true, true)
}

export interface UpdateVariantInput {
  id_producto_color: number
  id_color: number
  id_talla: number
  precio_compra: number
  precio_venta: number
  stock: number
}

export async function updateProduct(
  id: number,
  input: {
    nombre_producto?: string
    descripcion_producto?: string
    id_tipo?: number
    imagen_url?: string | null
    activo?: boolean
    variante?: UpdateVariantInput
  },
): Promise<ProductResponse> {
  const patch: Record<string, unknown> = {}

  if (input.nombre_producto !== undefined) patch.nombre_producto = input.nombre_producto
  if (input.descripcion_producto !== undefined) {
    patch.descripcion_producto = input.descripcion_producto
  }
  if (input.id_tipo !== undefined) patch.id_tipo = input.id_tipo
  if (input.imagen_url !== undefined) patch.imagen_url = input.imagen_url
  if (input.activo !== undefined) patch.activo = input.activo

  if (Object.keys(patch).length > 0) {
    const { data, error } = await supabaseAdmin
      .from('producto')
      .update(patch)
      .eq('id_producto', id)
      .select('id_producto')
      .maybeSingle()

    if (error) {
      throw safeApiError(
        'products.update',
        error,
        400,
        'No se pudo actualizar el producto. Revisa los datos',
      )
    }
    if (!data) throw new ApiError(404, 'Producto no encontrado')
  }

  if (input.variante) {
    await updateProductVariant(id, input.variante)
  }

  return getProduct(id, true, true)
}

async function updateProductVariant(
  productId: number,
  input: UpdateVariantInput,
): Promise<void> {
  const { data: current, error: currentError } = await supabaseAdmin
    .from('producto_color')
    .select('id_producto_color, id_producto, id_producto_talla')
    .eq('id_producto_color', input.id_producto_color)
    .eq('id_producto', productId)
    .maybeSingle()

  if (currentError) {
    throw safeApiError(
      'products.variant.current',
      currentError,
      500,
      'No se pudo consultar la variante',
    )
  }
  if (!current) throw new ApiError(404, 'La variante no pertenece al producto')

  const { data: existingTalla, error: tallaQueryError } = await supabaseAdmin
    .from('producto_talla')
    .select('id_producto_talla')
    .eq('id_producto', productId)
    .eq('id_talla', input.id_talla)
    .maybeSingle()

  if (tallaQueryError) {
    throw safeApiError(
      'products.variant.tallaQuery',
      tallaQueryError,
      500,
      'No se pudo consultar la talla de la variante',
    )
  }

  let productoTallaId: number

  if (existingTalla) {
    productoTallaId = Number(existingTalla.id_producto_talla)
  } else {
    const { data: createdTalla, error: tallaError } = await supabaseAdmin
      .from('producto_talla')
      .insert({ id_producto: productId, id_talla: input.id_talla })
      .select('id_producto_talla')
      .single()

    if (tallaError) {
      throw safeApiError(
        'products.variant.talla',
        tallaError,
        400,
        'No se pudo guardar la talla de la variante',
      )
    }
    productoTallaId = Number(createdTalla.id_producto_talla)
  }

  const { error: colorError } = await supabaseAdmin
    .from('producto_color')
    .update({
      id_producto_talla: productoTallaId,
      id_color: input.id_color,
      precio_compra: input.precio_compra,
      precio_venta: input.precio_venta,
      margen_ganancia: calculateMarginPercentage(
        input.precio_compra,
        input.precio_venta,
      ),
    })
    .eq('id_producto_color', input.id_producto_color)

  if (colorError) {
    if (colorError.code === '23505') {
      throw new ApiError(409, 'Ya existe una variante con ese color y talla')
    }
    throw safeApiError(
      'products.variant.color',
      colorError,
      400,
      'No se pudo actualizar la variante',
    )
  }

  const { data: inventory, error: inventoryError } = await supabaseAdmin
    .from('inventario')
    .select('id_inventario')
    .eq('id_producto_color', input.id_producto_color)
    .order('id_inventario')
    .limit(1)
    .maybeSingle()

  if (inventoryError) {
    throw safeApiError(
      'products.variant.inventory',
      inventoryError,
      500,
      'No se pudo consultar el inventario de la variante',
    )
  }

  if (inventory) {
    const { error: stockError } = await supabaseAdmin
      .from('inventario')
      .update({ stock: input.stock })
      .eq('id_inventario', inventory.id_inventario)

    if (stockError) {
      throw safeApiError(
        'products.variant.stockUpdate',
        stockError,
        400,
        'No se pudo actualizar el stock de la variante',
      )
    }
    return
  }

  const provider = await getOrCreateDemoProvider()
  const { error: stockError } = await supabaseAdmin.from('inventario').insert({
    id_producto_color: input.id_producto_color,
    id_proveedor: provider,
    stock: input.stock,
    minimo: 0,
  })

  if (stockError) {
    throw safeApiError(
      'products.variant.stockInsert',
      stockError,
      400,
      'No se pudo guardar el stock de la variante',
    )
  }
}

export async function deactivateProduct(id: number): Promise<ProductResponse> {
  return updateProduct(id, { activo: false })
}

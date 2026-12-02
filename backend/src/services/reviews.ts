import { supabaseAdmin } from '../config/supabase'
import { ApiError } from '../utils/http'
import type {
  ProductReviewsResponse,
  ReviewResponse,
  ReviewSummary,
} from '../types/domain'

interface ReviewRow {
  id_resena: number
  id_producto: number
  calificacion: number
  comentario: string | null
  fecha_creacion: string
  usuario: {
    nombre: string | null
    primer_apellido: string | null
  } | null
}

const REVIEW_SELECT = `
  id_resena, id_producto, calificacion, comentario, fecha_creacion,
  usuario ( nombre, primer_apellido )
`

/** Shows the author as "Nombre A." to avoid exposing full personal data. */
export function formatAuthorName(
  nombre: string | null | undefined,
  primerApellido: string | null | undefined,
): string {
  const name = (nombre ?? '').trim()
  const initial = (primerApellido ?? '').trim().charAt(0).toUpperCase()

  if (!name) return 'Cliente'
  return initial ? `${name} ${initial}.` : name
}

export async function getReviewSummary(productId: number): Promise<ReviewSummary> {
  const { data, error } = await supabaseAdmin
    .from('vw_producto_popularidad')
    .select('calificacion_promedio, total_resenas')
    .eq('id_producto', productId)
    .maybeSingle()

  if (error) {
    throw new ApiError(500, 'No se pudo consultar la calificación del producto')
  }

  return {
    calificacion_promedio: Number(data?.calificacion_promedio ?? 0),
    total_resenas: Number(data?.total_resenas ?? 0),
  }
}

export async function listProductReviews(
  productId: number,
): Promise<ProductReviewsResponse> {
  const [productResult, reviewsResult, resumen] = await Promise.all([
    supabaseAdmin
      .from('producto')
      .select('id_producto')
      .eq('id_producto', productId)
      .eq('activo', true)
      .maybeSingle(),
    supabaseAdmin
      .from('resena')
      .select(REVIEW_SELECT)
      .eq('id_producto', productId)
      .eq('aprobada', true)
      .order('fecha_creacion', { ascending: false }),
    getReviewSummary(productId),
  ])

  if (productResult.error) {
    throw new ApiError(500, 'No se pudo consultar el producto')
  }

  if (!productResult.data) {
    throw new ApiError(404, 'Producto no encontrado')
  }

  if (reviewsResult.error) {
    throw new ApiError(500, 'No se pudieron consultar las reseñas del producto')
  }

  const resenas = ((reviewsResult.data ?? []) as unknown as ReviewRow[]).map(
    (review): ReviewResponse => ({
      id_resena: review.id_resena,
      id_producto: review.id_producto,
      autor: formatAuthorName(
        review.usuario?.nombre,
        review.usuario?.primer_apellido,
      ),
      calificacion: Number(review.calificacion),
      comentario: review.comentario,
      fecha_creacion: review.fecha_creacion,
    }),
  )

  return { id_producto: productId, resumen, resenas }
}

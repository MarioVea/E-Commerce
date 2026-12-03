import type { User } from '@supabase/supabase-js'
import { supabaseAdmin } from '../config/supabase'
import { ApiError } from '../utils/http'
import { getOrCreateProfile } from './users'
import type {
  ProductReviewsResponse,
  ReviewResponse,
  ReviewSummary,
} from '../types/domain'
import type { CreateReviewInput, UpdateReviewInput } from '../validators/reviews'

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

export async function getReviewSummaries(
  productIds: number[],
): Promise<Map<number, ReviewSummary>> {
  const summaries = new Map<number, ReviewSummary>()

  if (productIds.length === 0) return summaries

  const { data, error } = await supabaseAdmin
    .from('vw_producto_popularidad')
    .select('id_producto, calificacion_promedio, total_resenas')
    .in('id_producto', productIds)

  if (error) {
    throw new ApiError(500, 'No se pudieron consultar las calificaciones de los productos')
  }

  for (const row of data ?? []) {
    summaries.set(Number(row.id_producto), {
      calificacion_promedio: Number(row.calificacion_promedio ?? 0),
      total_resenas: Number(row.total_resenas ?? 0),
    })
  }

  return summaries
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

function shapeReview(review: ReviewRow): ReviewResponse {
  return {
    id_resena: review.id_resena,
    id_producto: review.id_producto,
    autor: formatAuthorName(
      review.usuario?.nombre,
      review.usuario?.primer_apellido,
    ),
    calificacion: Number(review.calificacion),
    comentario: review.comentario,
    fecha_creacion: review.fecha_creacion,
  }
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

async function getOwnReviewId(
  reviewId: number,
  productId: number,
  usuarioId: number,
): Promise<number> {
  const { data, error } = await supabaseAdmin
    .from('resena')
    .select('id_resena')
    .eq('id_resena', reviewId)
    .eq('id_producto', productId)
    .eq('id_usuario', usuarioId)
    .maybeSingle()

  if (error) {
    throw new ApiError(500, 'No se pudo consultar la reseña')
  }

  if (!data) {
    throw new ApiError(404, 'Reseña no encontrada')
  }

  return data.id_resena
}

export async function createReview(
  user: User,
  productId: number,
  input: CreateReviewInput,
): Promise<ReviewResponse> {
  const profile = await getOrCreateProfile(user)
  await assertActiveProduct(productId)

  const { data, error } = await supabaseAdmin
    .from('resena')
    .insert({
      id_producto: productId,
      id_usuario: profile.id_usuario,
      calificacion: input.calificacion,
      comentario: input.comentario?.trim() || null,
    })
    .select(REVIEW_SELECT)
    .single()

  if (error) {
    if (error.code === '23505') {
      throw new ApiError(409, 'Ya has escrito una reseña para este producto')
    }

    throw new ApiError(400, 'No se pudo publicar la reseña')
  }

  return shapeReview(data as unknown as ReviewRow)
}

export async function updateReview(
  user: User,
  productId: number,
  reviewId: number,
  input: UpdateReviewInput,
): Promise<ReviewResponse> {
  const profile = await getOrCreateProfile(user)
  await getOwnReviewId(reviewId, productId, profile.id_usuario)

  const { data, error } = await supabaseAdmin
    .from('resena')
    .update({
      calificacion: input.calificacion,
      comentario: input.comentario?.trim() || null,
      fecha_actualizacion: new Date().toISOString(),
    })
    .eq('id_resena', reviewId)
    .eq('id_usuario', profile.id_usuario)
    .select(REVIEW_SELECT)
    .single()

  if (error) {
    throw new ApiError(400, 'No se pudo actualizar la reseña')
  }

  return shapeReview(data as unknown as ReviewRow)
}

export async function deleteReview(
  user: User,
  productId: number,
  reviewId: number,
): Promise<void> {
  const profile = await getOrCreateProfile(user)
  await getOwnReviewId(reviewId, productId, profile.id_usuario)

  const { error } = await supabaseAdmin
    .from('resena')
    .delete()
    .eq('id_resena', reviewId)
    .eq('id_usuario', profile.id_usuario)

  if (error) {
    throw new ApiError(400, 'No se pudo eliminar la reseña')
  }
}

import { Router } from 'express'
import { requireAuth } from '../middleware/auth'
import { ApiError, asyncHandler } from '../utils/http'
import { getProduct, listProducts } from '../services/products'
import {
  createReview,
  deleteReview,
  listProductReviews,
  updateReview,
} from '../services/reviews'
import { productListQuerySchema } from '../validators/products'
import { createReviewSchema, updateReviewSchema } from '../validators/reviews'

export const productsRouter = Router()

function parseId(raw: string, message: string): number {
  const id = Number(raw)

  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(400, message)
  }

  return id
}

productsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    if ('include_inactive' in req.query) {
      throw new ApiError(
        400,
        'El parámetro include_inactive no está permitido en el catálogo público',
      )
    }

    const query = productListQuerySchema.parse(req.query)
    const products = await listProducts({
      q: query.q,
      tipo: query.tipo,
      idTipo: query.id_tipo,
      marca: query.marca,
      idMarca: query.id_marca,
      precioMin: query.precio_min,
      precioMax: query.precio_max,
      color: query.color,
      idColor: query.id_color,
      talla: query.talla,
      idTalla: query.id_talla,
      disponible: query.disponible,
      orden: query.orden,
    })
    res.json(products)
  }),
)

productsRouter.get(
  '/:id/reviews',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'El identificador del producto no es válido')
    const reviews = await listProductReviews(id)
    res.json(reviews)
  }),
)

productsRouter.post(
  '/:id/reviews',
  requireAuth,
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'El identificador del producto no es válido')
    const input = createReviewSchema.parse(req.body)
    const review = await createReview(req.user!, id, input)

    res.status(201).json({
      message: 'Reseña publicada correctamente',
      resena: review,
    })
  }),
)

productsRouter.put(
  '/:id/reviews/:idResena',
  requireAuth,
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'El identificador del producto no es válido')
    const reviewId = parseId(req.params.idResena, 'El identificador de la reseña no es válido')
    const input = updateReviewSchema.parse(req.body)
    const review = await updateReview(req.user!, id, reviewId, input)

    res.json({
      message: 'Reseña actualizada correctamente',
      resena: review,
    })
  }),
)

productsRouter.delete(
  '/:id/reviews/:idResena',
  requireAuth,
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'El identificador del producto no es válido')
    const reviewId = parseId(req.params.idResena, 'El identificador de la reseña no es válido')
    await deleteReview(req.user!, id, reviewId)

    res.json({ message: 'Reseña eliminada correctamente' })
  }),
)

productsRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'El identificador del producto no es válido')
    const product = await getProduct(id)
    res.json(product)
  }),
)

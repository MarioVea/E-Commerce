import { Router } from 'express'
import { ApiError, asyncHandler } from '../utils/http'
import { getProduct, listProducts } from '../services/products'
import { listProductReviews } from '../services/reviews'
import { productListQuerySchema } from '../validators/products'

export const productsRouter = Router()

productsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const query = productListQuerySchema.parse(req.query)
    const products = await listProducts({
      q: query.q,
      tipo: query.tipo,
      idTipo: query.id_tipo,
      includeInactive: query.include_inactive === 'true',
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
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id <= 0) {
      throw new ApiError(400, 'El identificador del producto no es válido')
    }

    const reviews = await listProductReviews(id)
    res.json(reviews)
  }),
)

productsRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id <= 0) {
      throw new ApiError(400, 'El identificador del producto no es válido')
    }

    const product = await getProduct(id)
    res.json(product)
  }),
)

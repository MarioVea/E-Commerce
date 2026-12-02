import { Router } from 'express'
import { ApiError, asyncHandler } from '../utils/http'
import { getProduct, listProducts } from '../services/products'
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
    })
    res.json(products)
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

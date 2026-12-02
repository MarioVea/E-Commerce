import { Router } from 'express'
import { ApiError, asyncHandler } from '../utils/http'
import { getCategory, listCategories } from '../services/categories'

export const categoriesRouter = Router()

function parseCategoryId(raw: string): number {
  const id = Number(raw)

  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(400, 'El identificador de la categoría no es válido')
  }

  return id
}

categoriesRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const categories = await listCategories()
    res.json(categories)
  }),
)

categoriesRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const category = await getCategory(parseCategoryId(req.params.id))
    res.json(category)
  }),
)

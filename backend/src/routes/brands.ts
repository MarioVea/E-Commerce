import { Router } from 'express'
import { asyncHandler } from '../utils/http'
import { listBrands } from '../services/brands'

export const brandsRouter = Router()

brandsRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const brands = await listBrands()
    res.json(brands)
  }),
)

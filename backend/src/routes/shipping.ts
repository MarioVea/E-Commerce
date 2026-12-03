import { Router } from 'express'
import { asyncHandler } from '../utils/http'
import { listShippingMethods } from '../services/shipping'

export const shippingRouter = Router()

shippingRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const methods = await listShippingMethods()
    res.json(methods)
  }),
)

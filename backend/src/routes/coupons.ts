import { Router } from 'express'
import { asyncHandler } from '../utils/http'
import { priceCart } from '../services/orders'
import { validateCoupon } from '../services/coupons'
import { couponValidationSchema } from '../validators/orders'

export const couponsRouter = Router()

couponsRouter.post(
  '/validate',
  asyncHandler(async (req, res) => {
    const input = couponValidationSchema.parse(req.body)
    const priced = await priceCart(input.items)
    const result = await validateCoupon(input.codigo, priced.items)

    res.json(result)
  }),
)

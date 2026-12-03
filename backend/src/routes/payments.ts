import { Router } from 'express'
import { asyncHandler } from '../utils/http'
import { listPaymentMethods } from '../services/payments'

export const paymentsRouter = Router()

paymentsRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const methods = await listPaymentMethods()
    res.json(methods)
  }),
)

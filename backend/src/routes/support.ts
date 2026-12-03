import { Router } from 'express'
import { asyncHandler } from '../utils/http'
import { createSupportRequest } from '../services/support'
import { createSupportSchema } from '../validators/support'

export const supportRouter = Router()

supportRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const input = createSupportSchema.parse(req.body)
    const request = await createSupportRequest(input, req.user)

    res.status(201).json({
      message: 'Solicitud de soporte enviada correctamente',
      solicitud: request,
    })
  }),
)

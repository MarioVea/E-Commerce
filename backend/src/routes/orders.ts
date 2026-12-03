import { Router } from 'express'
import { ApiError, asyncHandler } from '../utils/http'
import {
  buildOrderConfirmation,
  cancelOrder,
  createOrder,
  getOrderForUser,
  getOrderTracking,
  listOrders,
  quoteOrder,
  returnOrder,
} from '../services/orders'
import {
  createOrderSchema,
  orderHistoryQuerySchema,
  quoteOrderSchema,
} from '../validators/orders'
import { createReturnSchema } from '../validators/returns'
import { createReturnRequest } from '../services/returns'

export const ordersRouter = Router()

function parseOrderId(raw: string): number {
  const id = Number(raw)

  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(400, 'El identificador del pedido no es válido')
  }

  return id
}

ordersRouter.post(
  '/quote',
  asyncHandler(async (req, res) => {
    const {
      items,
      codigo_cupon,
      id_direccion_envio,
      id_metodo_envio,
    } = quoteOrderSchema.parse(req.body)
    const quote = await quoteOrder(req.user!, items, {
      codigoCupon: codigo_cupon,
      idDireccionEnvio: id_direccion_envio,
      idMetodoEnvio: id_metodo_envio,
    })
    res.json(quote)
  }),
)

ordersRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const {
      items,
      codigo_cupon,
      id_direccion_envio,
      id_metodo_envio,
      id_metodo_pago,
    } = createOrderSchema.parse(req.body)
    const order = await createOrder(req.user!, items, {
      codigoCupon: codigo_cupon,
      idDireccionEnvio: id_direccion_envio,
      idMetodoEnvio: id_metodo_envio,
      idMetodoPago: id_metodo_pago,
    })
    res.status(201).json(buildOrderConfirmation(order))
  }),
)

ordersRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const { estado } = orderHistoryQuerySchema.parse(req.query)
    const orders = await listOrders(req.user!, false, { estado })
    res.json(orders)
  }),
)

ordersRouter.get(
  '/:id/tracking',
  asyncHandler(async (req, res) => {
    const id = parseOrderId(req.params.id)
    const tracking = await getOrderTracking(req.user!, id, false)
    res.json(tracking)
  }),
)

ordersRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const order = await getOrderForUser(req.user!, parseOrderId(req.params.id), false)
    res.json(order)
  }),
)

ordersRouter.post(
  '/:id/returns',
  asyncHandler(async (req, res) => {
    const id = parseOrderId(req.params.id)
    const input = createReturnSchema.parse(req.body)
    const request = await createReturnRequest(req.user!, id, input)

    res.status(201).json({
      message: 'Solicitud de devolución creada correctamente',
      solicitud: request,
    })
  }),
)

ordersRouter.post(
  '/:id/cancel',
  asyncHandler(async (req, res) => {
    const order = await cancelOrder(req.user!, parseOrderId(req.params.id), false)
    res.json(order)
  }),
)

ordersRouter.post(
  '/:id/return',
  asyncHandler(async (req, res) => {
    const order = await returnOrder(req.user!, parseOrderId(req.params.id), false)
    res.json(order)
  }),
)

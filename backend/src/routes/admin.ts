import { Request, Response, Router } from 'express'
import { env } from '../config/env'
import { supabaseAdmin } from '../config/supabase'
import { upload } from '../middleware/upload'
import { rateLimit } from '../middleware/rateLimit'
import { ApiError, asyncHandler, safeApiError } from '../utils/http'
import { bootstrapSchema } from '../validators/auth'
import {
  adminProductListQuerySchema,
  createProductSchema,
  updateProductSchema,
} from '../validators/products'
import {
  adminOrderListQuerySchema,
  updateOrderStatusSchema,
} from '../validators/orders'
import { parseCatalogPayload } from '../validators/catalogs'
import {
  createAdminUser,
  createProfile,
  getOrCreateProfile,
  listAdminUsers,
  listCustomers,
  listUsersWithEmail,
  splitFullName,
  updateAdminUser,
} from '../services/users'
import { customerListQuerySchema } from '../validators/customers'
import {
  listSupportRequests,
  respondSupportRequest,
} from '../services/support'
import {
  respondSupportSchema,
  supportListQuerySchema,
} from '../validators/support'
import {
  adminUserListQuerySchema,
  createAdminUserSchema,
  updateAdminUserSchema,
} from '../validators/users'
import {
  createProduct,
  deactivateProduct,
  getProduct,
  listProducts,
  updateProduct,
} from '../services/products'
import {
  getOrder,
  getStats,
  listOrders,
  updateOrderStatus,
} from '../services/orders'
import { listAllReturns, resolveReturn } from '../services/returns'
import { resolveReturnSchema } from '../validators/returns'
import {
  catalogKeys,
  createCatalogItem,
  deleteCatalogItem,
  listCatalog,
  updateCatalogItem,
} from '../services/catalogs'
import { uploadProductImage } from '../services/storage'
import {
  listInventory,
  updateInventoryItem,
} from '../services/inventory'
import {
  inventoryListQuerySchema,
  updateInventorySchema,
} from '../validators/inventory'
import {
  createCouponSchema,
  createPromotionSchema,
  marketingListQuerySchema,
  updateCouponSchema,
  updatePromotionSchema,
} from '../validators/marketing'
import {
  createCoupon,
  createPromotion,
  deactivateCoupon,
  deactivatePromotion,
  getCouponAdmin,
  getPromotionAdmin,
  listCoupons,
  listPromotions,
  updateCoupon,
  updatePromotion,
} from '../services/marketing'
import {
  getSalesReport,
  getSalesSummary,
  getTopProducts,
} from '../services/reports'
import {
  reportQuerySchema,
  topProductsQuerySchema,
} from '../validators/reports'

function parseProductId(raw: string): number {
  const id = Number(raw)

  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(400, 'El identificador del producto no es válido')
  }

  return id
}

function parseCatalogId(raw: string): number {
  const id = Number(raw)

  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(400, 'El identificador del registro no es válido')
  }

  return id
}

function parseInventoryId(raw: string): number {
  const id = Number(raw)

  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(400, 'El identificador de inventario no es válido')
  }

  return id
}

function parseUserId(raw: string): number {
  const id = Number(raw)

  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(400, 'El identificador del usuario no es válido')
  }

  return id
}

function parseMarketingId(raw: string): number {
  const id = Number(raw)

  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(400, 'El identificador no es válido')
  }

  return id
}

function parseReturnId(raw: string): number {
  const id = Number(raw)

  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(400, 'El identificador de la devolución no es válido')
  }

  return id
}

function parseOrderId(raw: string): number {
  const id = Number(raw)

  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(400, 'El identificador del pedido no es válido')
  }

  return id
}

/**
 * Admin clients that do not ask for pagination keep receiving the full list.
 * Pagination is applied only when `page` or `limit` is present in the query.
 */
function sendList<T>(
  req: Request,
  res: Response,
  items: T[],
  page: number,
  limit: number,
): void {
  const total = items.length
  const paginated = req.query.page !== undefined || req.query.limit !== undefined

  res.setHeader('X-Total-Count', String(total))
  res.setHeader('X-Page', String(paginated ? page : 1))
  res.setHeader('X-Limit', String(paginated ? limit : total))

  if (!paginated) {
    res.json(items)
    return
  }

  const start = (page - 1) * limit
  res.json(items.slice(start, start + limit))
}

/** Public routes: only the first-admin bootstrap. */
export const adminPublicRouter = Router()

/** Protected routes: mounted behind requireAuth + requireRole('admin'). */
export const adminRouter = Router()

adminPublicRouter.post(
  '/bootstrap',
  rateLimit({
    name: 'admin-bootstrap',
    windowMs: 15 * 60_000,
    max: 5,
    message:
      'Demasiados intentos de inicialización. Espera unos minutos e inténtalo de nuevo',
  }),
  asyncHandler(async (req, res) => {
    if (!env.adminBootstrapSecret) {
      throw new ApiError(
        500,
        'La variable ADMIN_BOOTSTRAP_SECRET no está configurada',
      )
    }

    const secret = req.header('x-bootstrap-secret') ?? (req.body?.secret as string | undefined)
    if (secret !== env.adminBootstrapSecret) {
      throw new ApiError(403, 'El secreto de inicialización no es válido')
    }

    const { data: list, error: listError } = await supabaseAdmin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    })

    if (listError) {
      throw safeApiError(
        'admin.bootstrap.listUsers',
        listError,
        500,
        'No se pudieron consultar los usuarios de autenticación',
      )
    }

    const adminExists = list.users.some((user) => user.app_metadata?.role === 'admin')
    if (adminExists) {
      throw new ApiError(
        409,
        'Ya existe un administrador. La inicialización está deshabilitada',
      )
    }

    const input = bootstrapSchema.parse(req.body)
    const fallback = splitFullName(input.fullName)
    const nombre = input.nombre ?? fallback.nombre
    const primerApellido = input.primerApellido ?? fallback.primerApellido

    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: input.email,
      password: input.password,
      email_confirm: true,
      app_metadata: { role: 'admin' },
      user_metadata: {
        full_name: input.fullName ?? `${nombre} ${primerApellido}`.trim(),
      },
    })

    if (error) {
      throw safeApiError(
        'admin.bootstrap.createUser',
        error,
        400,
        'No se pudo crear el usuario administrador. Revisa los datos',
      )
    }

    try {
      await createProfile(
        data.user.id,
        {
          nombre,
          primerApellido,
          segundoApellido: input.segundoApellido ?? null,
          fechaNacimiento: input.fechaNacimiento ?? null,
        },
        'admin',
      )
    } catch (profileError) {
      await supabaseAdmin.auth.admin.deleteUser(data.user.id)
      throw profileError
    }

    res.status(201).json({
      message: 'Administrador creado correctamente',
      user: { id: data.user.id, email: data.user.email, role: 'admin' },
    })
  }),
)

/* ------------------------------------------------------------------ */
/* Products                                                            */
/* ------------------------------------------------------------------ */

adminRouter.get(
  '/products',
  asyncHandler(async (req, res) => {
    const {
      q,
      tipo,
      id_tipo,
      marca,
      id_marca,
      precio_min,
      precio_max,
      color,
      id_color,
      talla,
      id_talla,
      disponible,
      activo,
      orden,
      include_inactive,
      page,
      limit,
    } = adminProductListQuerySchema.parse(req.query)

    const products = await listProducts({
      q,
      tipo,
      idTipo: id_tipo,
      marca,
      idMarca: id_marca,
      precioMin: precio_min,
      precioMax: precio_max,
      color,
      idColor: id_color,
      talla,
      idTalla: id_talla,
      disponible,
      activo,
      orden,
      includeInactive: include_inactive ?? false,
      includeCost: true,
    })

    sendList(req, res, products, page, limit)
  }),
)

adminRouter.get(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const product = await getProduct(parseProductId(req.params.id), true, true)
    res.json(product)
  }),
)

adminRouter.post(
  '/products',
  upload.single('imagen'),
  asyncHandler(async (req, res) => {
    if (typeof req.body.variantes === 'string') {
      try {
        req.body.variantes = JSON.parse(req.body.variantes)
      } catch {
        throw new ApiError(400, 'El formato de las variantes no es válido')
      }
    }

    const input = createProductSchema.parse(req.body)

    if (req.file) {
      input.imagen_url = await uploadProductImage(req.file)
    }

    const product = await createProduct(input)
    res.status(201).json(product)
  }),
)

adminRouter.put(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const input = updateProductSchema.parse(req.body)
    const product = await updateProduct(parseProductId(req.params.id), input)
    res.json(product)
  }),
)

adminRouter.post(
  '/products/:id/image',
  upload.single('imagen'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new ApiError(400, 'La imagen es obligatoria')
    }

    const imagen_url = await uploadProductImage(req.file)
    const product = await updateProduct(parseProductId(req.params.id), {
      imagen_url,
    })
    res.json(product)
  }),
)

adminRouter.delete(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const product = await deactivateProduct(parseProductId(req.params.id))
    res.json(product)
  }),
)

/* ------------------------------------------------------------------ */
/* Inventario                                                          */
/* ------------------------------------------------------------------ */

adminRouter.get(
  '/inventory',
  asyncHandler(async (req, res) => {
    const { page, limit, ...filters } = inventoryListQuerySchema.parse(
      req.query,
    )
    const items = await listInventory(filters)

    sendList(req, res, items, page, limit)
  }),
)

adminRouter.patch(
  '/inventory/:id',
  asyncHandler(async (req, res) => {
    const input = updateInventorySchema.parse(req.body)
    const item = await updateInventoryItem(
      parseInventoryId(req.params.id),
      input,
    )
    res.json(item)
  }),
)

/* ------------------------------------------------------------------ */
/* Orders                                                              */
/* ------------------------------------------------------------------ */

adminRouter.get(
  '/orders',
  asyncHandler(async (req, res) => {
    const {
      q,
      estado,
      id_usuario,
      id_metodo_pago,
      desde,
      hasta,
      page,
      limit,
    } = adminOrderListQuerySchema.parse(req.query)

    const orders = await listOrders(req.user!, true, {
      q,
      estado,
      idUsuario: id_usuario,
      idMetodoPago: id_metodo_pago,
      desde,
      hasta,
    })

    sendList(req, res, orders, page, limit)
  }),
)

adminRouter.get(
  '/orders/:id',
  asyncHandler(async (req, res) => {
    const order = await getOrder(parseOrderId(req.params.id))
    res.json(order)
  }),
)

adminRouter.patch(
  '/orders/:id/status',
  asyncHandler(async (req, res) => {
    const { estado, transportista, numero_guia } =
      updateOrderStatusSchema.parse(req.body)
    const order = await updateOrderStatus(
      parseOrderId(req.params.id),
      estado,
      { transportista, numeroGuia: numero_guia },
    )
    res.json(order)
  }),
)

adminRouter.get(
  '/returns',
  asyncHandler(async (_req, res) => {
    res.json(await listAllReturns())
  }),
)

adminRouter.patch(
  '/returns/:id',
  asyncHandler(async (req, res) => {
    const input = resolveReturnSchema.parse(req.body)
    const request = await resolveReturn(parseReturnId(req.params.id), input)

    res.json({
      message: 'Solicitud de devolución actualizada correctamente',
      solicitud: request,
    })
  }),
)

/* ------------------------------------------------------------------ */
/* Soporte a clientes                                                  */
/* ------------------------------------------------------------------ */

adminRouter.get(
  '/support',
  asyncHandler(async (req, res) => {
    const filters = supportListQuerySchema.parse(req.query)
    res.json(await listSupportRequests(filters))
  }),
)

adminRouter.patch(
  '/support/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id <= 0) {
      throw new ApiError(400, 'El identificador de la solicitud no es válido')
    }

    const input = respondSupportSchema.parse(req.body)
    const profile = await getOrCreateProfile(req.user!)
    const request = await respondSupportRequest(id, input, profile.id_usuario)

    res.json({
      message: 'Respuesta de soporte registrada correctamente',
      solicitud: request,
    })
  }),
)

/* ------------------------------------------------------------------ */
/* Cupones y promociones                                               */
/* ------------------------------------------------------------------ */

adminRouter.get(
  '/coupons',
  asyncHandler(async (req, res) => {
    const { page, limit, ...filters } = marketingListQuerySchema.parse(
      req.query,
    )
    const coupons = await listCoupons(filters)
    sendList(req, res, coupons, page, limit)
  }),
)

adminRouter.get(
  '/coupons/:id',
  asyncHandler(async (req, res) => {
    res.json(await getCouponAdmin(parseMarketingId(req.params.id)))
  }),
)

adminRouter.post(
  '/coupons',
  asyncHandler(async (req, res) => {
    const input = createCouponSchema.parse(req.body)
    res.status(201).json(await createCoupon(input))
  }),
)

adminRouter.put(
  '/coupons/:id',
  asyncHandler(async (req, res) => {
    const input = updateCouponSchema.parse(req.body)
    res.json(await updateCoupon(parseMarketingId(req.params.id), input))
  }),
)

adminRouter.delete(
  '/coupons/:id',
  asyncHandler(async (req, res) => {
    res.json(await deactivateCoupon(parseMarketingId(req.params.id)))
  }),
)

adminRouter.get(
  '/promotions',
  asyncHandler(async (req, res) => {
    const { page, limit, ...filters } = marketingListQuerySchema.parse(
      req.query,
    )
    const promotions = await listPromotions(filters)
    sendList(req, res, promotions, page, limit)
  }),
)

adminRouter.get(
  '/promotions/:id',
  asyncHandler(async (req, res) => {
    res.json(await getPromotionAdmin(parseMarketingId(req.params.id)))
  }),
)

adminRouter.post(
  '/promotions',
  asyncHandler(async (req, res) => {
    const input = createPromotionSchema.parse(req.body)
    res.status(201).json(await createPromotion(input))
  }),
)

adminRouter.put(
  '/promotions/:id',
  asyncHandler(async (req, res) => {
    const input = updatePromotionSchema.parse(req.body)
    res.json(await updatePromotion(parseMarketingId(req.params.id), input))
  }),
)

adminRouter.delete(
  '/promotions/:id',
  asyncHandler(async (req, res) => {
    res.json(await deactivatePromotion(parseMarketingId(req.params.id)))
  }),
)

/* ------------------------------------------------------------------ */
/* Users and stats                                                     */
/* ------------------------------------------------------------------ */

adminRouter.get(
  '/customers',
  asyncHandler(async (req, res) => {
    const {
      q,
      id_estado,
      solo_con_compras,
      desde,
      hasta,
      page,
      limit,
    } = customerListQuerySchema.parse(req.query)

    const customers = await listCustomers({
      q,
      idEstado: id_estado,
      soloConCompras: solo_con_compras,
      desde,
      hasta,
    })

    sendList(req, res, customers, page, limit)
  }),
)

adminRouter.get(
  '/users',
  asyncHandler(async (req, res) => {
    const { q, id_tipo_usuario, id_estado_usuario, page, limit } =
      adminUserListQuerySchema.parse(req.query)

    const users = await listAdminUsers({
      q,
      idTipoUsuario: id_tipo_usuario,
      idEstadoUsuario: id_estado_usuario,
    })

    sendList(req, res, users, page, limit)
  }),
)

adminRouter.post(
  '/users',
  asyncHandler(async (req, res) => {
    const input = createAdminUserSchema.parse(req.body)
    const user = await createAdminUser(input)
    res.status(201).json(user)
  }),
)

adminRouter.put(
  '/users/:id',
  asyncHandler(async (req, res) => {
    const input = updateAdminUserSchema.parse(req.body)
    const actor = await getOrCreateProfile(req.user!)
    const user = await updateAdminUser(
      parseUserId(req.params.id),
      input,
      actor.id_usuario,
    )
    res.json(user)
  }),
)

adminRouter.get(
  '/reports/summary',
  asyncHandler(async (req, res) => {
    const filters = reportQuerySchema.parse(req.query)
    res.json(await getSalesSummary(filters))
  }),
)

adminRouter.get(
  '/reports/sales',
  asyncHandler(async (req, res) => {
    const filters = reportQuerySchema.parse(req.query)
    res.json(await getSalesReport(filters))
  }),
)

adminRouter.get(
  '/reports/products',
  asyncHandler(async (req, res) => {
    const filters = topProductsQuerySchema.parse(req.query)
    res.json(await getTopProducts(filters))
  }),
)

adminRouter.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    res.json(await getStats())
  }),
)

/* ------------------------------------------------------------------ */
/* Catalogs (tipos de producto, colores, tallas, proveedores)          */
/* ------------------------------------------------------------------ */

adminRouter.get(
  '/catalogs',
  asyncHandler(async (_req, res) => {
    res.json(catalogKeys())
  }),
)

adminRouter.get(
  '/catalogs/:catalog',
  asyncHandler(async (req, res) => {
    res.json(await listCatalog(req.params.catalog))
  }),
)

adminRouter.post(
  '/catalogs/:catalog',
  asyncHandler(async (req, res) => {
    const payload = parseCatalogPayload(req.params.catalog, req.body, false)
    const item = await createCatalogItem(req.params.catalog, payload)
    res.status(201).json(item)
  }),
)

adminRouter.put(
  '/catalogs/:catalog/:id',
  asyncHandler(async (req, res) => {
    const payload = parseCatalogPayload(req.params.catalog, req.body, true)
    const item = await updateCatalogItem(
      req.params.catalog,
      parseCatalogId(req.params.id),
      payload,
    )
    res.json(item)
  }),
)

adminRouter.delete(
  '/catalogs/:catalog/:id',
  asyncHandler(async (req, res) => {
    res.json(
      await deleteCatalogItem(
        req.params.catalog,
        parseCatalogId(req.params.id),
      ),
    )
  }),
)

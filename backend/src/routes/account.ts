import { Router } from 'express'
import { ApiError, asyncHandler } from '../utils/http'
import {
  createAddress,
  deleteAddress,
  listAddresses,
  setDefaultAddress,
  updateAddress,
} from '../services/addresses'
import {
  getOrCreateProfile,
  profileResponse,
  updateProfileByAuthId,
} from '../services/users'
import { listUserReturns } from '../services/returns'
import { listUserSupportRequests } from '../services/support'
import { supportListQuerySchema } from '../validators/support'
import {
  addWishlistItem,
  listWishlist,
  removeWishlistItem,
} from '../services/wishlist'
import {
  createAddressSchema,
  updateAddressSchema,
} from '../validators/addresses'
import { updateProfileSchema } from '../validators/account'
import { wishlistItemSchema } from '../validators/wishlist'

export const accountRouter = Router()

function parseAddressId(raw: string): number {
  const id = Number(raw)

  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(400, 'El identificador de la dirección no es válido')
  }

  return id
}

accountRouter.patch(
  '/profile',
  asyncHandler(async (req, res) => {
    const input = updateProfileSchema.parse(req.body)
    const user = req.user!

    // Recover or create the profile if the auth account exists without one.
    await getOrCreateProfile(user)

    const profile = await updateProfileByAuthId(user.id, input)

    res.json({
      message: 'Perfil actualizado correctamente',
      user: profileResponse(user, profile),
    })
  }),
)

accountRouter.get(
  '/addresses',
  asyncHandler(async (req, res) => {
    const addresses = await listAddresses(req.user!.id)
    res.json(addresses)
  }),
)

accountRouter.post(
  '/addresses',
  asyncHandler(async (req, res) => {
    const input = createAddressSchema.parse(req.body)
    const address = await createAddress(req.user!.id, input)
    res.status(201).json(address)
  }),
)

accountRouter.put(
  '/addresses/:id',
  asyncHandler(async (req, res) => {
    const id = parseAddressId(req.params.id)
    const input = updateAddressSchema.parse(req.body)
    const address = await updateAddress(req.user!.id, id, input)
    res.json(address)
  }),
)

accountRouter.patch(
  '/addresses/:id/default',
  asyncHandler(async (req, res) => {
    const id = parseAddressId(req.params.id)
    const address = await setDefaultAddress(req.user!.id, id)
    res.json(address)
  }),
)

accountRouter.delete(
  '/addresses/:id',
  asyncHandler(async (req, res) => {
    const id = parseAddressId(req.params.id)
    const result = await deleteAddress(req.user!.id, id)
    res.json(result)
  }),
)

function parseProductId(raw: string): number {
  const id = Number(raw)

  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(400, 'El identificador del producto no es válido')
  }

  return id
}

accountRouter.get(
  '/returns',
  asyncHandler(async (req, res) => {
    const returns = await listUserReturns(req.user!)
    res.json(returns)
  }),
)

accountRouter.get(
  '/support',
  asyncHandler(async (req, res) => {
    const filters = supportListQuerySchema.parse(req.query)
    const requests = await listUserSupportRequests(req.user!, filters)
    res.json(requests)
  }),
)

accountRouter.get(
  '/wishlist',
  asyncHandler(async (req, res) => {
    const items = await listWishlist(req.user!.id)
    res.json(items)
  }),
)

accountRouter.post(
  '/wishlist',
  asyncHandler(async (req, res) => {
    const input = wishlistItemSchema.parse(req.body)
    const { item, created } = await addWishlistItem(
      req.user!.id,
      input.id_producto,
    )

    res.status(created ? 201 : 200).json({
      message: created
        ? 'Producto agregado a la lista de deseos'
        : 'El producto ya estaba en tu lista de deseos',
      item,
    })
  }),
)

accountRouter.delete(
  '/wishlist/:idProducto',
  asyncHandler(async (req, res) => {
    const id = parseProductId(req.params.idProducto)
    const result = await removeWishlistItem(req.user!.id, id)
    res.json(result)
  }),
)

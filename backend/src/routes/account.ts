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
import {
  createAddressSchema,
  updateAddressSchema,
} from '../validators/addresses'
import { updateProfileSchema } from '../validators/account'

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

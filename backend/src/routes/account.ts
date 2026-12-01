import { Router } from 'express'
import { asyncHandler } from '../utils/http'
import {
  getOrCreateProfile,
  profileResponse,
  updateProfileByAuthId,
} from '../services/users'
import { updateProfileSchema } from '../validators/account'

export const accountRouter = Router()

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

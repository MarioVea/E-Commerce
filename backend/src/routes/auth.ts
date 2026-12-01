import { Router } from 'express'
import { supabaseAdmin, supabaseAnon } from '../config/supabase'
import { requireAuth } from '../middleware/auth'
import { ApiError, asyncHandler } from '../utils/http'
import {
  createProfile,
  getProfileByAuthId,
  profileResponse,
  splitFullName,
} from '../services/users'
import { loginSchema, registerSchema } from '../validators/auth'

export const authRouter = Router()

function translateRegistrationError(error: {
  code?: string
  message: string
  status?: number
}): ApiError {
  const code = error.code ?? ''
  const message = error.message.toLowerCase()

  if (
    code === 'email_exists' ||
    code === 'user_already_exists' ||
    message.includes('already registered') ||
    message.includes('already been registered')
  ) {
    return new ApiError(409, 'Ya existe una cuenta con este correo electrónico')
  }

  if (
    code === 'weak_password' ||
    message.includes('password') ||
    message.includes('contraseña')
  ) {
    return new ApiError(400, 'La contraseña no cumple con los requisitos de seguridad')
  }

  if (
    code === 'over_email_send_rate_limit' ||
    code === 'over_request_rate_limit' ||
    error.status === 429
  ) {
    return new ApiError(
      429,
      'Demasiados intentos de registro. Espera un momento e inténtalo de nuevo',
    )
  }

  if (code === 'validation_failed' || code === 'invalid_email') {
    return new ApiError(400, 'Revisa los datos de la cuenta e inténtalo de nuevo')
  }

  return new ApiError(400, 'No se pudo crear la cuenta. Inténtalo de nuevo')
}

authRouter.post(
  '/register',
  asyncHandler(async (req, res) => {
    const input = registerSchema.parse(req.body)
    const fallback = splitFullName(input.fullName)
    const nombre = input.nombre ?? fallback.nombre
    const primerApellido = input.primerApellido ?? fallback.primerApellido

    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: input.email,
      password: input.password,
      email_confirm: true,
      app_metadata: { role: 'customer' },
      user_metadata: {
        full_name: input.fullName ?? `${nombre} ${primerApellido}`.trim(),
      },
    })

    if (error) {
      throw translateRegistrationError(error)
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
        'customer',
      )
    } catch {
      // Avoid orphan auth users if the profile could not be created.
      await supabaseAdmin.auth.admin.deleteUser(data.user.id)
      throw new ApiError(
        400,
        'No se pudo completar el registro. Revisa tus datos e inténtalo de nuevo',
      )
    }

    const { data: login, error: loginError } = await supabaseAnon.auth.signInWithPassword({
      email: input.email,
      password: input.password,
    })

    if (loginError) {
      throw new ApiError(
        401,
        'La cuenta se creó, pero no se pudo iniciar sesión. Inicia sesión manualmente',
      )
    }

    const profile = await getProfileByAuthId(data.user.id)

    res.status(201).json({
      user: profileResponse(login.user, profile),
      session: login.session,
    })
  }),
)

authRouter.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = loginSchema.parse(req.body)

    const { data, error } = await supabaseAnon.auth.signInWithPassword({ email, password })
    if (error) {
      throw new ApiError(401, error.message)
    }

    const profile = await getProfileByAuthId(data.user.id)

    res.json({
      user: profileResponse(data.user, profile),
      session: data.session,
    })
  }),
)

authRouter.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const profile = await getProfileByAuthId(req.user!.id)
    res.json({ user: profileResponse(req.user!, profile) })
  }),
)

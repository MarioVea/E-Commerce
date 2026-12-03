import { Router } from 'express'
import { env } from '../config/env'
import {
  createSupabaseAuthClient,
  supabaseAdmin,
  supabaseAnon,
} from '../config/supabase'
import { requireAuth } from '../middleware/auth'
import { emailKey, rateLimit } from '../middleware/rateLimit'
import { ApiError, asyncHandler } from '../utils/http'
import {
  createProfile,
  getOrCreateProfile,
  getProfileByAuthId,
  profileResponse,
  splitFullName,
} from '../services/users'
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../validators/auth'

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

function translateLoginError(error: {
  code?: string
  message: string
  status?: number
}): ApiError {
  const code = error.code ?? ''
  const message = error.message.toLowerCase()

  if (
    code === 'user_banned' ||
    message.includes('banned') ||
    message.includes('deshabilitada')
  ) {
    return new ApiError(
      403,
      'Tu cuenta está deshabilitada. Contacta al equipo de soporte',
    )
  }

  if (code === 'email_not_confirmed' || message.includes('email not confirmed')) {
    return new ApiError(
      403,
      'Debes confirmar tu correo electrónico antes de iniciar sesión',
    )
  }

  if (
    code === 'over_request_rate_limit' ||
    code === 'over_email_send_rate_limit' ||
    error.status === 429
  ) {
    return new ApiError(
      429,
      'Demasiados intentos de inicio de sesión. Espera un momento e inténtalo de nuevo',
    )
  }

  if (
    code === 'invalid_credentials' ||
    message.includes('invalid login credentials')
  ) {
    return new ApiError(401, 'Correo o contraseña incorrectos')
  }

  return new ApiError(401, 'No se pudo iniciar sesión. Inténtalo de nuevo')
}

function translatePasswordResetError(error: {
  code?: string
  message: string
  status?: number
}): ApiError {
  const code = error.code ?? ''
  const message = error.message.toLowerCase()

  if (code === 'same_password' || message.includes('same password')) {
    return new ApiError(
      400,
      'La nueva contraseña debe ser diferente a la contraseña actual',
    )
  }

  if (code === 'weak_password' || message.includes('password')) {
    return new ApiError(400, 'La contraseña no cumple con los requisitos de seguridad')
  }

  if (
    code === 'session_not_found' ||
    code === 'invalid_jwt' ||
    message.includes('jwt') ||
    message.includes('session')
  ) {
    return new ApiError(
      401,
      'El enlace de recuperación es inválido o expiró. Solicita uno nuevo',
    )
  }

  if (
    code === 'over_request_rate_limit' ||
    code === 'over_email_send_rate_limit' ||
    error.status === 429
  ) {
    return new ApiError(
      429,
      'Demasiados intentos. Espera un momento e inténtalo de nuevo',
    )
  }

  return new ApiError(
    400,
    'No se pudo actualizar la contraseña. Inténtalo de nuevo',
  )
}

authRouter.post(
  '/register',
  rateLimit({
    name: 'register',
    windowMs: 15 * 60_000,
    max: 5,
    key: emailKey,
    message:
      'Demasiados intentos de registro. Espera unos minutos e inténtalo de nuevo',
  }),
  asyncHandler(async (req, res) => {
    const input = registerSchema.parse(req.body)
    const fallback = splitFullName(input.fullName)
    const nombre = input.nombre ?? fallback.nombre
    const primerApellido = input.primerApellido ?? fallback.primerApellido

    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: input.email,
      password: input.password,
      email_confirm: !env.requireEmailConfirmation,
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

    if (env.requireEmailConfirmation) {
      const { error: confirmError } = await supabaseAnon.auth.resend({
        type: 'signup',
        email: input.email,
        options: {
          emailRedirectTo: `${env.frontendUrl.replace(/\/+$/, '')}/login`,
        },
      })

      if (confirmError) {
        console.error('[auth/register] confirmation email', confirmError.message)
      }

      res.status(201).json({
        requiresEmailConfirmation: true,
        message:
          'Cuenta creada. Revisa tu correo electrónico y confirma tu cuenta para iniciar sesión',
      })
      return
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
  rateLimit({
    name: 'login',
    windowMs: 15 * 60_000,
    max: 10,
    key: emailKey,
    message:
      'Demasiados intentos de inicio de sesión. Espera unos minutos e inténtalo de nuevo',
  }),
  asyncHandler(async (req, res) => {
    const { email, password } = loginSchema.parse(req.body)

    const { data, error } = await supabaseAnon.auth.signInWithPassword({ email, password })
    if (error) {
      throw translateLoginError(error)
    }

    if (!data.session) {
      throw new ApiError(401, 'No se pudo iniciar la sesión. Inténtalo de nuevo')
    }

    const profile = await getOrCreateProfile(data.user)
    const estado = profile.estado_usuario?.nombre_estado_usuario?.trim().toLowerCase()

    if (estado && estado !== 'activo') {
      throw new ApiError(
        403,
        'Tu cuenta está deshabilitada. Contacta al equipo de soporte',
      )
    }

    res.json({
      user: profileResponse(data.user, profile),
      session: data.session,
    })
  }),
)

authRouter.post(
  '/forgot-password',
  rateLimit({
    name: 'forgot-password',
    windowMs: 15 * 60_000,
    max: 5,
    key: emailKey,
    message:
      'Demasiadas solicitudes de recuperación. Espera unos minutos e inténtalo de nuevo',
  }),
  asyncHandler(async (req, res) => {
    const { email } = forgotPasswordSchema.parse(req.body)
    const redirectTo = `${env.frontendUrl.replace(/\/+$/, '')}/reset-password`

    const { error } = await supabaseAnon.auth.resetPasswordForEmail(email, {
      redirectTo,
    })

    if (error) {
      const code = error.code ?? ''
      const message = error.message.toLowerCase()

      if (
        code === 'over_request_rate_limit' ||
        code === 'over_email_send_rate_limit' ||
        error.status === 429
      ) {
        throw new ApiError(
          429,
          'Demasiadas solicitudes de recuperación. Espera un momento e inténtalo de nuevo',
        )
      }

      const userNotFound =
        code === 'user_not_found' || message.includes('user not found')

      if (!userNotFound) {
        console.error('[auth/forgot-password]', error.message)
        throw new ApiError(
          502,
          'No se pudo enviar el correo de recuperación. Inténtalo más tarde',
        )
      }
    }

    res.json({
      message:
        'Si el correo está registrado, recibirás un enlace para restablecer tu contraseña',
    })
  }),
)

authRouter.post(
  '/resend-confirmation',
  rateLimit({
    name: 'resend-confirmation',
    windowMs: 15 * 60_000,
    max: 5,
    key: emailKey,
    message:
      'Demasiadas solicitudes de confirmación. Espera unos minutos e inténtalo de nuevo',
  }),
  asyncHandler(async (req, res) => {
    const { email } = forgotPasswordSchema.parse(req.body)

    const { error } = await supabaseAnon.auth.resend({
      type: 'signup',
      email,
      options: {
        emailRedirectTo: `${env.frontendUrl.replace(/\/+$/, '')}/login`,
      },
    })

    if (error) {
      const code = error.code ?? ''
      const message = error.message.toLowerCase()

      if (
        code === 'over_request_rate_limit' ||
        code === 'over_email_send_rate_limit' ||
        error.status === 429
      ) {
        throw new ApiError(
          429,
          'Demasiadas solicitudes de confirmación. Espera unos minutos e inténtalo de nuevo',
        )
      }

      console.error('[auth/resend-confirmation]', error.message)
    }

    res.json({
      message:
        'Si tu cuenta está pendiente de confirmación, recibirás un nuevo enlace en tu correo',
    })
  }),
)

authRouter.post(
  '/reset-password',
  rateLimit({
    name: 'reset-password',
    windowMs: 15 * 60_000,
    max: 10,
    message:
      'Demasiados intentos de restablecimiento. Espera unos minutos e inténtalo de nuevo',
  }),
  asyncHandler(async (req, res) => {
    const { accessToken, refreshToken, password } = resetPasswordSchema.parse(req.body)
    const client = createSupabaseAuthClient()

    const { error: sessionError } = await client.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    })

    if (sessionError) {
      throw new ApiError(
        401,
        'El enlace de recuperación es inválido o expiró. Solicita uno nuevo',
      )
    }

    const { error } = await client.auth.updateUser({ password })

    if (error) {
      throw translatePasswordResetError(error)
    }

    res.json({
      message: 'Contraseña actualizada correctamente. Ya puedes iniciar sesión',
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

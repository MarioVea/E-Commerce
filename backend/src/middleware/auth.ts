import { NextFunction, Request, Response } from 'express'
import { supabaseAnon } from '../config/supabase'
import { ApiError } from '../utils/http'
import type { AppRole } from '../types/express'

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const header = req.headers.authorization
    if (!header?.startsWith('Bearer ')) {
      throw new ApiError(401, 'Falta el token de autenticación')
    }

    const token = header.slice('Bearer '.length)
    const { data, error } = await supabaseAnon.auth.getUser(token)

    if (error || !data.user) {
      throw new ApiError(401, 'El token no es válido o ha expirado')
    }

    req.user = data.user
    req.role = resolveRole(data.user.app_metadata?.role)
    next()
  } catch (err) {
    next(err)
  }
}

export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const header = req.headers.authorization

  if (!header?.startsWith('Bearer ')) {
    next()
    return
  }

  try {
    const token = header.slice('Bearer '.length)
    const { data, error } = await supabaseAnon.auth.getUser(token)

    if (!error && data.user) {
      req.user = data.user
      req.role = resolveRole(data.user.app_metadata?.role)
    }
  } catch {
    // La autenticación es opcional: una sesión inválida se trata como anónima.
  }

  next()
}

export function resolveRole(rawRole: unknown): AppRole {
  return rawRole === 'admin' ? 'admin' : 'customer'
}

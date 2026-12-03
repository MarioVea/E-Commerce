import { NextFunction, Request, Response } from 'express'
import { ZodError } from 'zod'
import { ApiError } from '../utils/http'

interface HttpLikeError {
  status?: number
  statusCode?: number
  type?: string
  code?: string
  message?: string
}

function asHttpLikeError(err: unknown): HttpLikeError | null {
  if (typeof err !== 'object' || err === null) return null
  return err as HttpLikeError
}

/**
 * Translates errors thrown by Express body parsers and Multer into Spanish
 * responses with the correct HTTP status.
 */
function mapRequestError(err: unknown): { status: number; message: string } | null {
  const error = asHttpLikeError(err)
  if (!error) return null

  if (error.type === 'entity.parse.failed') {
    return {
      status: 400,
      message:
        'El cuerpo de la solicitud no es un JSON válido. Revisa la sintaxis e inténtalo de nuevo',
    }
  }

  if (error.type === 'entity.too.large' || error.code === 'LIMIT_FILE_SIZE') {
    return {
      status: 413,
      message: 'El contenido enviado supera el tamaño máximo permitido',
    }
  }

  if (
    error.type === 'charset.unsupported' ||
    error.type === 'encoding.unsupported' ||
    error.code === 'LIMIT_UNEXPECTED_FILE'
  ) {
    return {
      status: 415,
      message: 'El formato o la codificación del contenido no es compatible',
    }
  }

  if (error.type === 'request.aborted') {
    return {
      status: 400,
      message: 'La solicitud se interrumpió antes de completarse',
    }
  }

  if (error.type === 'request.size.invalid' || error.code === 'LIMIT_PART_COUNT') {
    return {
      status: 400,
      message: 'El tamaño declarado de la solicitud no coincide con su contenido',
    }
  }

  const status = error.status ?? error.statusCode

  // Only body-parser style client errors (4xx) are translated here.
  if (typeof status === 'number' && status >= 400 && status < 500) {
    return {
      status,
      message:
        status === 415
          ? 'El formato o la codificación del contenido no es compatible'
          : 'La solicitud no se pudo procesar; revisa los datos enviados',
    }
  }

  return null
}

export function notFound(_req: Request, res: Response): void {
  res.status(404).json({ error: 'Recurso no encontrado' })
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof ZodError) {
    res.status(400).json({ error: 'Error de validación', details: err.flatten() })
    return
  }

  if (err instanceof ApiError) {
    res.status(err.status).json({ error: err.message })
    return
  }

  const requestError = mapRequestError(err)

  if (requestError) {
    res.status(requestError.status).json({ error: requestError.message })
    return
  }

  console.error('[error]', err)
  res.status(500).json({ error: 'Error interno del servidor' })
}

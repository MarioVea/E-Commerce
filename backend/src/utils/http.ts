import { NextFunction, Request, RequestHandler, Response } from 'express'

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

type AsyncRoute = (req: Request, res: Response, next: NextFunction) => Promise<unknown>

export function asyncHandler(handler: AsyncRoute): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next)
  }
}

/**
 * Logs the original database error on the server and returns a safe API error.
 * Never expose Supabase/Postgres messages to the client.
 */
export function safeApiError(
  context: string,
  error: unknown,
  status: number,
  message: string,
): ApiError {
  console.error(`[${context}]`, error)
  return new ApiError(status, message)
}

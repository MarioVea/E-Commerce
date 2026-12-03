import { NextFunction, Request, Response } from 'express'
import { ApiError } from '../utils/http'

interface RateLimitOptions {
  /** Identifies the counter group, e.g. "login". */
  name: string
  windowMs: number
  max: number
  message?: string
  /** Extra key data, such as the normalized email being targeted. */
  key?: (req: Request) => string | undefined
}

interface Counter {
  count: number
  resetAt: number
}

const counters = new Map<string, Counter>()
let lastSweep = Date.now()

function sweep(now: number): void {
  // Cleanup runs at most once per minute to keep the map small.
  if (now - lastSweep < 60_000) return
  lastSweep = now

  for (const [key, counter] of counters) {
    if (counter.resetAt <= now) counters.delete(key)
  }
}

function clientIp(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'desconocido'
}

/**
 * Fixed-window in-memory rate limiter. Each backend instance keeps its own
 * counters, which is enough for this single-container deployment.
 */
export function rateLimit(options: RateLimitOptions) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const now = Date.now()
    sweep(now)

    const extra = options.key?.(req)
    const key = [options.name, clientIp(req), extra ?? ''].join(':')
    const current = counters.get(key)

    if (!current || current.resetAt <= now) {
      counters.set(key, { count: 1, resetAt: now + options.windowMs })
      next()
      return
    }

    current.count += 1

    if (current.count > options.max) {
      next(
        new ApiError(
          429,
          options.message ??
            'Demasiadas solicitudes. Espera un momento e inténtalo de nuevo',
        ),
      )
      return
    }

    next()
  }
}

/** Normalizes an email from the body so it can be used as part of the key. */
export function emailKey(req: Request): string | undefined {
  const email = (req.body as { email?: unknown } | undefined)?.email
  return typeof email === 'string' ? email.trim().toLowerCase() : undefined
}

/** Only used by tests to reset in-memory state. */
export function resetRateLimits(): void {
  counters.clear()
  lastSweep = Date.now()
}

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '../../utils/cn'

export interface PaginationProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  className?: string
}

type PageToken = number | 'ellipsis-left' | 'ellipsis-right'

function buildPageTokens(page: number, totalPages: number): PageToken[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  const tokens: PageToken[] = [1]
  const start = Math.max(2, page - 1)
  const end = Math.min(totalPages - 1, page + 1)

  if (start > 2) tokens.push('ellipsis-left')
  for (let current = start; current <= end; current += 1) {
    tokens.push(current)
  }
  if (end < totalPages - 1) tokens.push('ellipsis-right')
  tokens.push(totalPages)

  return tokens
}

/**
 * Paginación accesible con puntos suspensivos para catálogos y tablas.
 */
export function Pagination({
  page,
  totalPages,
  onPageChange,
  className,
}: PaginationProps) {
  if (totalPages <= 1) return null

  const tokens = buildPageTokens(page, totalPages)

  return (
    <nav
      aria-label="Paginación"
      className={cn('flex items-center justify-center gap-1.5', className)}
    >
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        aria-label="Página anterior"
        className="inline-flex h-9 w-9 items-center justify-center rounded-control border border-line bg-cream text-ink transition-colors hover:bg-sand disabled:pointer-events-none disabled:opacity-45"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </button>

      {tokens.map((token) => {
        if (typeof token !== 'number') {
          return (
            <span
              key={token}
              className="px-1.5 text-sm text-ink-muted select-none"
              aria-hidden="true"
            >
              …
            </span>
          )
        }

        const isActive = token === page
        return (
          <button
            key={token}
            type="button"
            onClick={() => onPageChange(token)}
            aria-current={isActive ? 'page' : undefined}
            aria-label={`Página ${token}`}
            className={cn(
              'inline-flex h-9 min-w-[2.25rem] items-center justify-center rounded-control px-2.5 text-sm font-medium tabular-nums transition-colors',
              isActive
                ? 'bg-primary text-cream shadow-soft'
                : 'border border-line bg-cream text-ink hover:bg-sand',
            )}
          >
            {token}
          </button>
        )
      })}

      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        aria-label="Página siguiente"
        className="inline-flex h-9 w-9 items-center justify-center rounded-control border border-line bg-cream text-ink transition-colors hover:bg-sand disabled:pointer-events-none disabled:opacity-45"
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  )
}

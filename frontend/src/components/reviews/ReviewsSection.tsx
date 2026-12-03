import { useQuery } from '@tanstack/react-query'
import { MessageSquareQuote, Star } from 'lucide-react'
import { api } from '../../services/api'
import type { ProductReviews, Review } from '../../types'
import { cn } from '../../utils/cn'
import { Avatar, ErrorState, Rating, Skeleton } from '../ui'

const dateFormatter = new Intl.DateTimeFormat('es-MX', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

function formatDate(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date)
}

function ReviewCard({ review }: { review: Review }) {
  return (
    <article className="rounded-card border border-line bg-cream p-4 shadow-soft sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar name={review.autor} size="sm" />
          <div>
            <p className="text-sm font-semibold text-ink">{review.autor}</p>
            <p className="text-xs text-ink-muted">
              {formatDate(review.fecha_creacion)}
            </p>
          </div>
        </div>
        <Rating
          value={review.calificacion}
          showValue={false}
          size="sm"
          className="shrink-0"
        />
      </header>

      {review.comentario ? (
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          {review.comentario}
        </p>
      ) : (
        <p className="mt-3 text-sm italic text-ink-muted">
          El cliente no dejó un comentario.
        </p>
      )}
    </article>
  )
}

function ReviewsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {Array.from({ length: 2 }, (_, index) => (
        <div
          key={index}
          className="rounded-card border border-line bg-cream p-5 shadow-soft"
        >
          <div className="flex items-center gap-3">
            <Skeleton className="h-8 w-8 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton variant="text" className="w-1/2" />
              <Skeleton variant="text" className="w-1/3" />
            </div>
          </div>
          <Skeleton variant="text" className="mt-4 w-full" />
          <Skeleton variant="text" className="mt-2 w-4/5" />
        </div>
      ))}
    </div>
  )
}

export interface ReviewsSectionProps {
  productId: number
  className?: string
}

/**
 * Promedio y listado de reseñas aprobadas de un producto.
 */
export function ReviewsSection({ productId, className }: ReviewsSectionProps) {
  const reviewsQuery = useQuery({
    queryKey: ['product-reviews', productId],
    queryFn: async () => {
      const res = await api.get<ProductReviews>(
        `/products/${productId}/reviews`,
      )
      return res.data
    },
  })

  const summary = reviewsQuery.data?.resumen
  const reviews = reviewsQuery.data?.resenas ?? []
  const hasReviews = Boolean(summary && summary.total_resenas > 0)

  return (
    <section
      aria-labelledby="product-reviews-title"
      className={cn('mt-12 border-t border-line pt-10', className)}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
            Opiniones
          </p>
          <h2
            id="product-reviews-title"
            className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl"
          >
            Reseñas de la comunidad
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
            Solo mostramos reseñas aprobadas por nuestro equipo.
          </p>
        </div>

        {hasReviews && summary && (
          <div className="flex items-center gap-4 rounded-card border border-line bg-cream px-4 py-3 shadow-soft">
            <span className="font-display text-4xl font-bold leading-none text-ink tabular-nums">
              {summary.calificacion_promedio.toFixed(1)}
            </span>
            <div>
              <Rating
                value={summary.calificacion_promedio}
                showValue={false}
                size="md"
              />
              <p className="mt-1 text-xs text-ink-muted">
                {summary.total_resenas}{' '}
                {summary.total_resenas === 1
                  ? 'reseña aprobada'
                  : 'reseñas aprobadas'}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-6">
        {reviewsQuery.isLoading && <ReviewsSkeleton />}

        {reviewsQuery.isError && (
          <ErrorState
            title="No pudimos cargar las reseñas"
            description="Revisa tu conexión y vuelve a intentarlo."
            onRetry={() => reviewsQuery.refetch()}
          />
        )}

        {!reviewsQuery.isLoading &&
          !reviewsQuery.isError &&
          reviews.length === 0 && (
            <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-line bg-sand/35 px-6 py-10 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-sand text-ink-muted">
                <MessageSquareQuote
                  className="h-6 w-6"
                  aria-hidden="true"
                />
              </div>
              <h3 className="font-display text-lg font-semibold text-ink">
                Aún no hay reseñas
              </h3>
              <p className="mt-1.5 max-w-md text-sm text-ink-muted">
                Cuando alguien compre esta gorra podrá compartir su opinión
                aquí.
              </p>
            </div>
          )}

        {reviews.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            {reviews.map((review) => (
              <ReviewCard key={review.id_resena} review={review} />
            ))}
          </div>
        )}
      </div>

      {hasReviews && (
        <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-ink-muted">
          <Star className="h-3.5 w-3.5 fill-warning text-warning" aria-hidden="true" />
          Promedio calculado sobre reseñas aprobadas.
        </p>
      )}
    </section>
  )
}

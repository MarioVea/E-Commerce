import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { MessageSquareQuote, PenLine, Star } from 'lucide-react'
import { api } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import type { ProductReviews, Review } from '../../types'
import { cn } from '../../utils/cn'
import { buttonBaseClasses, buttonVariantClasses } from '../ui/buttonStyles'
import {
  Avatar,
  Button,
  ErrorState,
  Field,
  Modal,
  Rating,
  Skeleton,
  Textarea,
} from '../ui'

const dateFormatter = new Intl.DateTimeFormat('es-MX', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

const MAX_COMMENT_LENGTH = 1000
const RATING_VALUES = [1, 2, 3, 4, 5] as const

function formatDate(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date)
}

function readErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (
      error as {
        response?: { data?: { error?: string; message?: string } }
      }
    ).response
    return response?.data?.error ?? response?.data?.message ?? fallback
  }
  return fallback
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
 * Promedio, listado de reseñas aprobadas y formulario para publicar una nueva.
 */
export function ReviewsSection({ productId, className }: ReviewsSectionProps) {
  const { user } = useAuth()
  const toast = useToast()
  const queryClient = useQueryClient()

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [formError, setFormError] = useState('')

  const reviewsQuery = useQuery({
    queryKey: ['product-reviews', productId],
    queryFn: async () => {
      const res = await api.get<ProductReviews>(
        `/products/${productId}/reviews`,
      )
      return res.data
    },
  })

  const createReviewMutation = useMutation({
    mutationFn: async (input: { calificacion: number; comentario: string }) => {
      const res = await api.post<{ resena: Review }>(
        `/products/${productId}/reviews`,
        {
          calificacion: input.calificacion,
          comentario: input.comentario || null,
        },
      )
      return res.data.resena
    },
    onSuccess: () => {
      toast.success(
        'Reseña enviada',
        'Tu opinión se publicará cuando sea aprobada por nuestro equipo.',
      )
      setIsFormOpen(false)
      setRating(5)
      setComment('')
      setFormError('')
      queryClient.invalidateQueries({
        queryKey: ['product-reviews', productId],
      })
      queryClient.invalidateQueries({ queryKey: ['product'] })
    },
    onError: (error: unknown) => {
      setFormError(
        readErrorMessage(
          error,
          'No pudimos publicar tu reseña. Intenta nuevamente.',
        ),
      )
    },
  })

  const summary = reviewsQuery.data?.resumen
  const reviews = reviewsQuery.data?.resenas ?? []
  const hasReviews = Boolean(summary && summary.total_resenas > 0)

  function openForm(): void {
    setFormError('')
    setIsFormOpen(true)
  }

  function closeForm(): void {
    if (createReviewMutation.isPending) return
    setIsFormOpen(false)
    setFormError('')
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()

    if (!user) {
      setFormError('Inicia sesión para publicar una reseña.')
      return
    }

    if (rating < 1 || rating > 5) {
      setFormError('Selecciona una calificación de 1 a 5 estrellas.')
      return
    }

    if (comment.trim().length > MAX_COMMENT_LENGTH) {
      setFormError(
        `El comentario no puede superar los ${MAX_COMMENT_LENGTH} caracteres.`,
      )
      return
    }

    setFormError('')
    createReviewMutation.mutate({
      calificacion: rating,
      comentario: comment.trim(),
    })
  }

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

        <div className="flex flex-wrap items-center gap-3">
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

          {user ? (
            <Button
              onClick={openForm}
              leftIcon={<PenLine className="h-4 w-4" aria-hidden="true" />}
            >
              Escribir reseña
            </Button>
          ) : (
            <Link
              to="/login"
              state={{ from: `/product/${productId}` }}
              className={cn(
                buttonBaseClasses,
                buttonVariantClasses.secondary,
                'h-10 px-4 text-sm',
              )}
            >
              Inicia sesión para reseñar
            </Link>
          )}
        </div>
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
                <MessageSquareQuote className="h-6 w-6" aria-hidden="true" />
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
          <Star
            className="h-3.5 w-3.5 fill-warning text-warning"
            aria-hidden="true"
          />
          Promedio calculado sobre reseñas aprobadas.
        </p>
      )}

      {user && (
        <Modal
          open={isFormOpen}
          onClose={closeForm}
          title="Escribe tu reseña"
          description="Comparte tu experiencia con esta gorra. Se publicará después de ser aprobada."
          size="md"
          footer={
            <>
              <Button
                variant="ghost"
                onClick={closeForm}
                disabled={createReviewMutation.isPending}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                form="review-form"
                loading={createReviewMutation.isPending}
              >
                Publicar reseña
              </Button>
            </>
          }
        >
          <form id="review-form" onSubmit={handleSubmit} className="space-y-5">
            <div>
              <p className="text-sm font-medium text-ink">
                Calificación{' '}
                <span className="text-danger" aria-hidden="true">
                  *
                </span>
              </p>
              <div
                role="radiogroup"
                aria-label="Calificación de 1 a 5 estrellas"
                className="mt-2 inline-flex items-center gap-1"
              >
                {RATING_VALUES.map((value) => {
                  const isActive = value <= rating
                  const isSelected = value === rating

                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-label={`${value} ${
                        value === 1 ? 'estrella' : 'estrellas'
                      }`}
                      onClick={() => {
                        setRating(value)
                        setFormError('')
                      }}
                      className={cn(
                        'rounded-control p-1 transition-colors hover:bg-sand focus:outline-none focus-visible:shadow-focus',
                        isSelected && 'bg-primary/10',
                      )}
                    >
                      <Star
                        className={cn(
                          'h-7 w-7 transition-colors',
                          isActive
                            ? 'fill-warning text-warning'
                            : 'text-line',
                        )}
                        aria-hidden="true"
                      />
                    </button>
                  )
                })}
                <span className="ml-2 text-sm font-semibold text-ink tabular-nums">
                  {rating}/5
                </span>
              </div>
            </div>

            <Field
              label="Comentario (opcional)"
              htmlFor="review-comment"
              hint="Cuéntanos qué te gustó o qué podríamos mejorar."
            >
              <Textarea
                id="review-comment"
                value={comment}
                maxLength={MAX_COMMENT_LENGTH}
                onChange={(event) => {
                  setComment(event.target.value)
                  if (formError) setFormError('')
                }}
                placeholder="Escribe tu opinión sobre esta gorra..."
                error={Boolean(formError)}
              />
            </Field>

            <div className="flex items-center justify-between gap-3 text-xs text-ink-muted">
              <span>Tu reseña será revisada antes de publicarse.</span>
              <span className="tabular-nums">
                {comment.length}/{MAX_COMMENT_LENGTH}
              </span>
            </div>

            {formError && (
              <p role="alert" className="text-sm font-medium text-danger">
                {formError}
              </p>
            )}
          </form>
        </Modal>
      )}
    </section>
  )
}

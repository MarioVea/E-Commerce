import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import {
  ArrowRight,
  ChevronRight,
  Heart,
  RotateCcw,
  ShieldCheck,
  Truck,
} from 'lucide-react'
import { api } from '../services/api'
import type { Product } from '../types'
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  Price,
  Rating,
  Skeleton,
  SkeletonCard,
} from '../components/ui'
import { buttonBaseClasses, buttonVariantClasses } from '../components/ui/buttonStyles'
import { cn } from '../utils/cn'

interface Category {
  id_tipo: number
  nombre_tipo: string
  total_productos: number
}

const benefits = [
  {
    icon: Truck,
    title: 'Envío gratis',
    description: 'En compras desde $999 MXN a todo el país.',
  },
  {
    icon: RotateCcw,
    title: 'Devoluciones fáciles',
    description: 'Tienes 30 días para cambiar o devolver tu pedido.',
  },
  {
    icon: ShieldCheck,
    title: 'Pago seguro',
    description: 'Tus datos y transacciones siempre protegidos.',
  },
  {
    icon: Heart,
    title: 'Atención directa',
    description: 'Resolvemos tus dudas antes y después de comprar.',
  },
]

interface SectionHeadingProps {
  eyebrow: string
  title: string
  description?: string
  action?: ReactNode
}

function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: SectionHeadingProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
          {eyebrow}
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">
          {title}
        </h2>
        {description && (
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-muted">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  )
}

function FeaturedProductCard({ product }: { product: Product }) {
  const hasReviews = product.total_resenas > 0

  return (
    <Link
      to={`/product/${product.id_producto}`}
      className="group block h-full focus-visible:outline-none"
    >
      <Card
        interactive
        padding="none"
        className="flex h-full flex-col overflow-hidden"
      >
        <div className="relative aspect-[4/5] overflow-hidden bg-sand">
          {product.imagen_url ? (
            <img
              src={product.imagen_url}
              alt={product.nombre_producto}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 bg-sand/80 text-ink-muted">
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-cream font-display text-lg font-bold text-primary shadow-soft">
                GS
              </span>
              <span className="text-xs font-medium uppercase tracking-wider">
                Imagen próximamente
              </span>
            </div>
          )}

          <div className="absolute left-3 top-3 flex flex-col gap-1.5">
            {!product.disponible && <Badge variant="danger">Agotado</Badge>}
            {product.disponible && hasReviews && (
              <Badge variant="primary">Favorito</Badge>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
            {product.marca ?? product.tipo ?? 'Gorras Store'}
          </p>
          <h3 className="mt-1.5 line-clamp-2 font-display text-base font-semibold leading-snug text-ink transition-colors group-hover:text-primary-dark dark:group-hover:text-primary">
            {product.nombre_producto}
          </h3>

          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
            {hasReviews ? (
              <Rating
                value={product.calificacion_promedio}
                count={product.total_resenas}
              />
            ) : (
              <span className="text-xs font-medium text-ink-muted">
                Recién llegado
              </span>
            )}
            <Price amount={product.precio} size="sm" />
          </div>
        </div>
      </Card>
    </Link>
  )
}

export default function Home() {
  const categoriesQuery = useQuery({
    queryKey: ['home-categories'],
    queryFn: async () => {
      const res = await api.get<Category[]>('/categories')
      return res.data
    },
  })

  const featuredQuery = useQuery({
    queryKey: ['home-featured-products'],
    queryFn: async () => {
      const res = await api.get<Product[]>('/products', {
        params: { orden: 'popularidad' },
      })
      return res.data
    },
  })

  const categories = categoriesQuery.data ?? []
  const featured = (featuredQuery.data ?? []).slice(0, 4)
  const heroProduct = featuredQuery.data?.[0]

  return (
    <>
      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
          <div className="py-4 sm:py-8">
            <p className="inline-flex w-fit items-center gap-2 rounded-pill border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-primary-dark dark:text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Nueva colección
            </p>

            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.05] text-ink sm:text-5xl lg:text-6xl">
              Gorras con
              <br />
              <span className="text-primary">actitud urbana</span>
            </h1>

            <p className="mt-5 max-w-lg text-base leading-relaxed text-ink-muted sm:text-lg">
              Diseños auténticos, materiales duraderos y stock real. Encuentra
              la gorra que acompaña tu estilo todos los días.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/catalog"
                className={cn(
                  buttonBaseClasses,
                  buttonVariantClasses.primary,
                  'h-12 px-6 text-base',
                )}
              >
                Comprar ahora
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/catalog"
                className={cn(
                  buttonBaseClasses,
                  buttonVariantClasses.secondary,
                  'h-12 px-6 text-base',
                )}
              >
                Ver catálogo
              </Link>
            </div>

            <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-line pt-6">
              <div>
                <dt className="text-xs uppercase tracking-wider text-ink-muted">
                  Envío
                </dt>
                <dd className="mt-1 font-display text-sm font-semibold text-ink">
                  Gratis desde $999
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-ink-muted">
                  Devoluciones
                </dt>
                <dd className="mt-1 font-display text-sm font-semibold text-ink">
                  30 días
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-ink-muted">
                  Atención
                </dt>
                <dd className="mt-1 font-display text-sm font-semibold text-ink">
                  Directa y humana
                </dd>
              </div>
            </dl>
          </div>

          {/* Composición editorial */}
          <div className="relative">
            <div className="absolute -right-4 top-10 hidden h-28 w-28 rounded-full border border-primary/30 sm:block" />
            <div className="absolute -left-4 bottom-10 hidden h-16 w-16 rounded-full bg-primary/15 sm:block" />

            <div className="relative overflow-hidden rounded-panel border border-line bg-olive shadow-elevated">
              {heroProduct?.imagen_url ? (
                <img
                  src={heroProduct.imagen_url}
                  alt={heroProduct.nombre_producto}
                  className="h-[380px] w-full object-cover sm:h-[480px]"
                />
              ) : (
                <div className="flex h-[380px] flex-col items-center justify-center gap-4 bg-olive text-white sm:h-[480px]">
                  <span className="inline-flex h-20 w-20 items-center justify-center rounded-full border border-white/25 bg-white/10 font-display text-2xl font-bold">
                    GS
                  </span>
                  <p className="font-display text-2xl font-semibold">
                    Colección urbana
                  </p>
                </div>
              )}

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-6 pt-16 text-white">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/80">
                  Lanzamiento 001
                </p>
                <p className="mt-1 font-display text-2xl font-bold">
                  Hecho para la calle
                </p>
                <p className="mt-1 text-sm text-white/80">
                  Ediciones limitadas y clásicos que nunca fallan.
                </p>
              </div>
            </div>

            <div className="absolute -left-4 bottom-8 hidden rounded-card border border-line bg-cream p-4 shadow-card sm:block">
              <p className="font-display text-xl font-bold text-ink">+1,200</p>
              <p className="text-xs text-ink-muted">clientes contentos</p>
            </div>
          </div>
        </div>
      </section>

      {/* Categorías */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <SectionHeading
          eyebrow="Explora"
          title="Encuentra tu estilo"
          description="Filtra por categoría y descubre las gorras que mejor van contigo."
          action={
            <Link
              to="/catalog"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-dark transition-colors hover:text-primary dark:text-primary"
            >
              Ver todo
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        />

        {categoriesQuery.isLoading && (
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-44 w-full" />
            ))}
          </div>
        )}

        {categoriesQuery.isError && (
          <p className="mt-8 rounded-card border border-line bg-sand/50 px-4 py-3 text-sm text-ink-muted">
            No pudimos cargar las categorías. Puedes seguir explorando el
            catálogo completo.
          </p>
        )}

        {!categoriesQuery.isLoading &&
          !categoriesQuery.isError &&
          categories.length === 0 && (
            <EmptyState
              className="mt-8"
              title="Aún no hay categorías publicadas"
              description="Estamos preparando nuevas colecciones. Mientras tanto, revisa el catálogo completo."
              action={
                <Link
                  to="/catalog"
                  className={cn(
                    buttonBaseClasses,
                    buttonVariantClasses.primary,
                    'h-10 px-4 text-sm',
                  )}
                >
                  Ver catálogo
                </Link>
              }
            />
          )}

        {categories.length > 0 && (
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.slice(0, 8).map((category, index) => (
              <Link
                key={category.id_tipo}
                to={`/catalog/${encodeURIComponent(category.nombre_tipo)}`}
                className="group flex flex-col justify-between rounded-card border border-line bg-cream p-5 shadow-soft transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-elevated"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="font-display text-3xl font-bold text-line transition-colors group-hover:text-primary/50">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-sand text-ink transition-colors group-hover:bg-primary group-hover:text-cream">
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>

                <div className="mt-8">
                  <h3 className="font-display text-lg font-semibold text-ink">
                    {category.nombre_tipo}
                  </h3>
                  <p className="mt-1 text-sm text-ink-muted">
                    {category.total_productos}{' '}
                    {category.total_productos === 1
                      ? 'producto disponible'
                      : 'productos disponibles'}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Destacados */}
      <section className="border-y border-line bg-sand/30">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <SectionHeading
            eyebrow="Lo más buscado"
            title="Destacados de la semana"
            description="Una selección de las gorras favoritas de nuestra comunidad."
            action={
              <Link
                to="/catalog"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-dark transition-colors hover:text-primary dark:text-primary"
              >
                Ver catálogo completo
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />

          {featuredQuery.isLoading && (
            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }, (_, index) => (
                <SkeletonCard key={index} />
              ))}
            </div>
          )}

          {featuredQuery.isError && (
            <ErrorState
              className="mt-8"
              title="No pudimos cargar los destacados"
              description="Revisa tu conexión e intenta de nuevo."
              onRetry={() => featuredQuery.refetch()}
            />
          )}

          {!featuredQuery.isLoading &&
            !featuredQuery.isError &&
            featured.length === 0 && (
              <EmptyState
                className="mt-8"
                title="Todavía no hay productos destacados"
                description="Estamos preparando la próxima colección. Vuelve pronto para descubrirla."
                action={
                  <Link
                    to="/catalog"
                    className={cn(
                      buttonBaseClasses,
                      buttonVariantClasses.primary,
                      'h-10 px-4 text-sm',
                    )}
                  >
                    Ir al catálogo
                  </Link>
                }
              />
            )}

          {featured.length > 0 && (
            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((product) => (
                <FeaturedProductCard
                  key={product.id_producto}
                  product={product}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Beneficios */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <SectionHeading
          eyebrow="Compra con confianza"
          title="Pensado para tu día a día"
          description="Cada pedido incluye acompañamiento real, desde la elección hasta la entrega."
        />

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map((benefit) => {
            const Icon = benefit.icon
            return (
              <Card key={benefit.title} variant="sand" padding="md">
                <span className="flex h-11 w-11 items-center justify-center rounded-control bg-olive/15 text-olive">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-base font-semibold text-ink">
                  {benefit.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                  {benefit.description}
                </p>
              </Card>
            )
          })}
        </div>
      </section>
    </>
  )
}

import { Link } from 'react-router-dom'
import { Heart, ShoppingBag, Trash2 } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { useWishlist, type WishlistItem } from '../hooks/useWishlist'
import { cn } from '../utils/cn'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Price,
  Rating,
  SkeletonCard,
} from '../components/ui'
import { buttonBaseClasses, buttonVariantClasses } from '../components/ui/buttonStyles'
import { formatOrderDate } from '../utils/orders'

function WishlistSkeleton() {
  return (
    <div
      className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
      aria-hidden="true"
    >
      {Array.from({ length: 3 }, (_, index) => (
        <SkeletonCard key={index} />
      ))}
    </div>
  )
}

export default function Wishlist() {
  const { addItem } = useCart()
  const toast = useToast()
  const {
    items,
    isLoading,
    isError,
    refetch,
    remove,
    removingProductId,
    isUpdating,
  } = useWishlist()

  function handleAddToCart(item: WishlistItem): void {
    const availableVariant = item.variantes.find(
      (variant) => variant.disponible && variant.stock > 0,
    )

    if (!availableVariant) {
      toast.warning(
        'Producto agotado',
        'Esta gorra no tiene variantes disponibles por ahora.',
      )
      return
    }

    addItem({
      id_producto_color: availableVariant.id_producto_color,
      id_producto: item.id_producto,
      nombre_producto: item.nombre_producto,
      color: availableVariant.color,
      talla: availableVariant.talla,
      precio: availableVariant.precio_venta,
      imagen_url: item.imagen_url,
      stock: availableVariant.stock,
    })

    toast.success(
      'Agregado al carrito',
      `${item.nombre_producto} · ${availableVariant.color ?? 'Color'} / ${
        availableVariant.talla ?? 'Única'
      }`,
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">
            Lista de deseos
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">
            Guarda tus gorras favoritas para compararlas o agregarlas al carrito
            cuando quieras.
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-ink-muted">
              {items.length === 1
                ? '1 producto guardado'
                : `${items.length} productos guardados`}
            </p>
            <Link
              to="/catalog"
              className={cn(
                buttonBaseClasses,
                buttonVariantClasses.secondary,
                'h-9 px-3.5 text-sm',
              )}
            >
              Explorar catálogo
            </Link>
          </div>
        )}
      </div>

      {isLoading && <WishlistSkeleton />}

      {isError && (
        <ErrorState
          title="No pudimos cargar tu lista de deseos"
          description="Revisa tu conexión y vuelve a intentarlo."
          onRetry={() => refetch()}
        />
      )}

      {!isLoading && !isError && items.length === 0 && (
        <EmptyState
          icon={<Heart className="h-6 w-6" aria-hidden="true" />}
          title="Tu lista de deseos está vacía"
          description="Explora el catálogo y toca el corazón en cualquier gorra para guardarla aquí."
          action={
            <Link
              to="/catalog"
              className={cn(
                buttonBaseClasses,
                buttonVariantClasses.primary,
                'h-10 px-4 text-sm',
              )}
            >
              Explorar catálogo
            </Link>
          }
        />
      )}

      {!isLoading && !isError && items.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => {
            const availableVariant = item.variantes.find(
              (variant) => variant.disponible && variant.stock > 0,
            )
            const hasReviews = item.total_resenas > 0
            const savedDate = formatOrderDate(item.fecha_agregado)
            const isRemoving = removingProductId === item.id_producto

            return (
              <Card
                key={item.id_producto}
                padding="none"
                className="group flex h-full flex-col overflow-hidden transition-all duration-150 hover:border-primary/40 hover:shadow-elevated"
              >
                <Link
                  to={`/product/${item.id_producto}`}
                  className="relative block aspect-[4/5] overflow-hidden bg-sand focus-visible:outline-none focus-visible:shadow-focus"
                  aria-label={`Ver ${item.nombre_producto}`}
                >
                  {item.imagen_url ? (
                    <img
                      src={item.imagen_url}
                      alt={item.nombre_producto}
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

                  <div className="absolute left-3 top-3">
                    {availableVariant ? (
                      <Badge variant="olive">Disponible</Badge>
                    ) : (
                      <Badge variant="danger">Agotado</Badge>
                    )}
                  </div>
                </Link>

                <div className="flex flex-1 flex-col p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                    {item.marca ?? item.tipo ?? 'Gorras Store'}
                  </p>

                  <Link
                    to={`/product/${item.id_producto}`}
                    className="mt-1.5 line-clamp-2 font-display text-base font-semibold leading-snug text-ink transition-colors hover:text-primary-dark dark:hover:text-primary"
                  >
                    {item.nombre_producto}
                  </Link>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    {hasReviews ? (
                      <Rating
                        value={item.calificacion_promedio}
                        count={item.total_resenas}
                      />
                    ) : (
                      <span className="text-xs font-medium text-ink-muted">
                        Sin reseñas todavía
                      </span>
                    )}
                    <Price amount={item.precio} size="sm" />
                  </div>

                  <p className="mt-2 text-xs text-ink-muted">
                    Guardado el {savedDate.date}
                  </p>

                  <div className="mt-auto flex flex-col gap-2 pt-4">
                    <Button
                      size="sm"
                      fullWidth
                      variant={availableVariant ? 'primary' : 'secondary'}
                      disabled={!availableVariant}
                      onClick={() => handleAddToCart(item)}
                      leftIcon={
                        <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                      }
                    >
                      {availableVariant
                        ? 'Agregar al carrito'
                        : 'Producto agotado'}
                    </Button>

                    <Button
                      size="sm"
                      fullWidth
                      variant="ghost"
                      loading={isRemoving}
                      disabled={isUpdating && !isRemoving}
                      onClick={() => remove(item.id_producto)}
                      leftIcon={
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      }
                      className="text-danger hover:bg-danger/10"
                    >
                      Quitar de favoritos
                    </Button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

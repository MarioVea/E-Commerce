import { Link } from 'react-router-dom'
import { Heart, ShoppingBag } from 'lucide-react'
import type { Product } from '../../types'
import { useCart } from '../../context/CartContext'
import { useToast } from '../../context/ToastContext'
import { useWishlist } from '../../hooks/useWishlist'
import { cn } from '../../utils/cn'
import { Badge, Button, Card, IconButton, Price, Rating } from '../ui'

export interface ProductCardProps {
  product: Product
  className?: string
}

/**
 * Tarjeta de producto con imagen, marca, calificación, precio,
 * acceso a la lista de deseos y agregado rápido al carrito.
 */
export function ProductCard({ product, className }: ProductCardProps) {
  const { addItem } = useCart()
  const toast = useToast()
  const { isWishlisted, toggle, isUpdating } = useWishlist()

  const availableVariant = product.variantes.find(
    (variant) => variant.disponible && variant.stock > 0,
  )
  const wishlisted = isWishlisted(product.id_producto)
  const hasReviews = product.total_resenas > 0

  function handleAddToCart(): void {
    if (!availableVariant) {
      toast.warning(
        'Producto agotado',
        'Esta gorra no tiene variantes disponibles por ahora.',
      )
      return
    }

    addItem({
      id_producto_color: availableVariant.id_producto_color,
      id_producto: product.id_producto,
      nombre_producto: product.nombre_producto,
      color: availableVariant.color,
      talla: availableVariant.talla,
      precio: availableVariant.precio_venta,
      imagen_url: product.imagen_url,
      stock: availableVariant.stock,
    })

    toast.success(
      'Agregado al carrito',
      `${product.nombre_producto} · ${availableVariant.color ?? 'Color'} / ${
        availableVariant.talla ?? 'Única'
      }`,
    )
  }

  return (
    <Card
      padding="none"
      className={cn(
        'group relative flex h-full flex-col overflow-hidden transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-elevated',
        className,
      )}
    >
      <Link
        to={`/product/${product.id_producto}`}
        className="relative block aspect-[4/5] overflow-hidden bg-sand focus-visible:outline-none focus-visible:shadow-focus"
        aria-label={`Ver ${product.nombre_producto}`}
      >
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
          {product.disponible && !hasReviews && (
            <Badge variant="olive">Recién llegado</Badge>
          )}
        </div>
      </Link>

      <IconButton
        label={
          wishlisted
            ? 'Quitar de la lista de deseos'
            : 'Agregar a la lista de deseos'
        }
        onClick={() => toggle(product)}
        disabled={isUpdating}
        aria-pressed={wishlisted}
        className={cn(
          'absolute right-3 top-3 border border-line bg-cream/95 backdrop-blur-sm',
          wishlisted && 'text-primary',
        )}
      >
        <Heart
          className={cn('h-4 w-4', wishlisted && 'fill-primary')}
          aria-hidden="true"
        />
      </IconButton>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
          {product.marca ?? product.tipo ?? 'Gorras Store'}
        </p>

        <Link
          to={`/product/${product.id_producto}`}
          className="mt-1.5 line-clamp-2 font-display text-base font-semibold leading-snug text-ink transition-colors hover:text-primary-dark dark:hover:text-primary"
        >
          {product.nombre_producto}
        </Link>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          {hasReviews ? (
            <Rating
              value={product.calificacion_promedio}
              count={product.total_resenas}
            />
          ) : (
            <span className="text-xs font-medium text-ink-muted">
              Sin reseñas todavía
            </span>
          )}
          <Price amount={product.precio} size="sm" />
        </div>

        <Button
          className="mt-4"
          size="sm"
          fullWidth
          variant={availableVariant ? 'primary' : 'secondary'}
          disabled={!availableVariant}
          onClick={handleAddToCart}
          leftIcon={<ShoppingBag className="h-4 w-4" aria-hidden="true" />}
        >
          {availableVariant ? 'Agregar al carrito' : 'Producto agotado'}
        </Button>
      </div>
    </Card>
  )
}

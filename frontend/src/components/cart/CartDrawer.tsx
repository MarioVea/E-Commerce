import { Link } from 'react-router-dom'
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import { useCart } from '../../context/CartContext'
import { useToast } from '../../context/ToastContext'
import type { CartItem } from '../../types'
import { cn } from '../../utils/cn'
import {
  Drawer,
  EmptyState,
  IconButton,
  Price,
  formatCurrency,
} from '../ui'
import { buttonBaseClasses, buttonVariantClasses } from '../ui/buttonStyles'

export interface CartDrawerProps {
  open: boolean
  onClose: () => void
}

/**
 * Drawer lateral de acceso rápido al carrito desde la cabecera de la tienda.
 */
export function CartDrawer({ open, onClose }: CartDrawerProps) {
  const { items, count, total, updateQuantity, removeItem } = useCart()
  const toast = useToast()

  function handleRemove(item: CartItem): void {
    removeItem(item.id_producto_color)
    toast.success('Producto eliminado del carrito', item.nombre_producto)
  }

  const description =
    count === 0
      ? 'Aún no agregas productos'
      : count === 1
        ? '1 artículo en tu bolsa'
        : `${count} artículos en tu bolsa`

  const footer =
    items.length > 0 ? (
      <div className="space-y-3">
        <div className="flex items-baseline justify-between gap-4">
          <span className="text-sm font-medium text-ink-muted">
            Subtotal estimado
          </span>
          <Price amount={total} size="lg" />
        </div>

        <p className="text-xs text-ink-muted">
          Envío, impuestos y cupones se calculan al pagar.
        </p>

        <div className="grid gap-2 pt-1">
          <Link
            to="/checkout"
            onClick={onClose}
            className={cn(
              buttonBaseClasses,
              buttonVariantClasses.primary,
              'h-11 w-full px-4 text-sm',
            )}
          >
            Ir al checkout
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to="/cart"
            onClick={onClose}
            className={cn(
              buttonBaseClasses,
              buttonVariantClasses.secondary,
              'h-10 w-full px-4 text-sm',
            )}
          >
            Ver carrito completo
          </Link>
        </div>
      </div>
    ) : undefined

  return (
    <Drawer
      open={open}
      onClose={onClose}
      side="right"
      size="md"
      title="Tu carrito"
      description={description}
      footer={footer}
    >
      {items.length === 0 ? (
        <div className="py-8">
          <EmptyState
            icon={<ShoppingBag className="h-6 w-6" aria-hidden="true" />}
            title="Tu carrito está vacío"
            description="Explora nuestras gorras y agrega tus modelos favoritos para verlos aquí."
            action={
              <Link
                to="/catalog"
                onClick={onClose}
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
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {items.map((item) => (
            <li
              key={item.id_producto_color}
              className="flex gap-3.5 py-4 first:pt-0 last:pb-0"
            >
              <Link
                to={`/product/${item.id_producto}`}
                onClick={onClose}
                className="h-20 w-20 shrink-0 overflow-hidden rounded-control border border-line bg-sand focus-visible:outline-none focus-visible:shadow-focus"
                aria-label={`Ver ${item.nombre_producto}`}
              >
                {item.imagen_url ? (
                  <img
                    src={item.imagen_url}
                    alt={item.nombre_producto}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-ink-muted">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-cream font-display text-xs font-bold text-primary">
                      GS
                    </span>
                  </div>
                )}
              </Link>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    to={`/product/${item.id_producto}`}
                    onClick={onClose}
                    className="line-clamp-2 font-display text-sm font-semibold text-ink transition-colors hover:text-primary-dark dark:hover:text-primary"
                  >
                    {item.nombre_producto}
                  </Link>
                  <IconButton
                    label={`Quitar ${item.nombre_producto}`}
                    size="sm"
                    onClick={() => handleRemove(item)}
                    className="-mr-1 -mt-1 text-ink-muted hover:bg-danger/10 hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </IconButton>
                </div>

                <p className="mt-0.5 text-xs text-ink-muted">
                  {item.color ?? 'Color estándar'} · Talla{' '}
                  {item.talla ?? 'Única'}
                </p>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="inline-flex items-center rounded-control border border-line bg-canvas">
                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(
                          item.id_producto_color,
                          item.cantidad - 1,
                        )
                      }
                      disabled={item.cantidad <= 1}
                      aria-label={`Disminuir cantidad de ${item.nombre_producto}`}
                      className="flex h-8 w-8 items-center justify-center rounded-l-control text-ink-muted transition-colors hover:bg-sand hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span
                      className="min-w-7 text-center text-xs font-semibold text-ink tabular-nums"
                      aria-live="polite"
                    >
                      {item.cantidad}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(
                          item.id_producto_color,
                          item.cantidad + 1,
                        )
                      }
                      disabled={item.cantidad >= item.stock}
                      aria-label={`Aumentar cantidad de ${item.nombre_producto}`}
                      className="flex h-8 w-8 items-center justify-center rounded-r-control text-ink-muted transition-colors hover:bg-sand hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <p className="text-sm font-semibold text-ink tabular-nums">
                    {formatCurrency(item.precio * item.cantidad)}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Drawer>
  )
}

import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import type { CartItem } from '../types'
import { cn } from '../utils/cn'
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  Price,
  formatCurrency,
} from '../components/ui'
import { buttonBaseClasses, buttonVariantClasses } from '../components/ui/buttonStyles'

function QuantityStepper({
  item,
  onChange,
}: {
  item: CartItem
  onChange: (nextQuantity: number) => void
}) {
  return (
    <div className="inline-flex items-center rounded-control border border-line bg-cream">
      <button
        type="button"
        onClick={() => onChange(item.cantidad - 1)}
        disabled={item.cantidad <= 1}
        aria-label={`Disminuir cantidad de ${item.nombre_producto}`}
        className="flex h-9 w-9 items-center justify-center rounded-l-control text-ink-muted transition-colors hover:bg-sand hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Minus className="h-4 w-4" aria-hidden="true" />
      </button>
      <span
        className="min-w-9 text-center text-sm font-semibold text-ink tabular-nums"
        aria-live="polite"
      >
        {item.cantidad}
      </span>
      <button
        type="button"
        onClick={() => onChange(item.cantidad + 1)}
        disabled={item.cantidad >= item.stock}
        aria-label={`Aumentar cantidad de ${item.nombre_producto}`}
        className="flex h-9 w-9 items-center justify-center rounded-r-control text-ink-muted transition-colors hover:bg-sand hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  )
}

export default function Cart() {
  const { user } = useAuth()
  const { items, count, total, updateQuantity, removeItem, clear } = useCart()
  const toast = useToast()
  const [confirmClearOpen, setConfirmClearOpen] = useState(false)

  function handleRemoveItem(item: CartItem): void {
    removeItem(item.id_producto_color)
    toast.success('Producto eliminado del carrito', item.nombre_producto)
  }

  function handleClearCart(): void {
    clear()
    setConfirmClearOpen(false)
    toast.success('Carrito vaciado', 'Se eliminaron todos los productos.')
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Breadcrumbs
        items={[{ label: 'Inicio', to: '/' }, { label: 'Carrito' }]}
      />

      <header className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
            Tu bolsa
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Carrito de compras
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {items.length === 0
              ? 'Agrega tus gorras favoritas antes de pasar al pago.'
              : count === 1
                ? '1 artículo listo para tu pedido.'
                : `${count} artículos listos para tu pedido.`}
          </p>
        </div>

        {items.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setConfirmClearOpen(true)}
            leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
            className="text-danger hover:bg-danger/10"
          >
            Vaciar carrito
          </Button>
        )}
      </header>

      {items.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={<ShoppingBag className="h-6 w-6" aria-hidden="true" />}
            title="Tu carrito está vacío"
            description="Explora nuestro catálogo de gorras urbanas y agrega tus modelos favoritos para comenzar tu compra."
            action={
              <Link
                to="/catalog"
                className={cn(
                  buttonBaseClasses,
                  buttonVariantClasses.primary,
                  'h-10 px-5 text-sm',
                )}
              >
                Explorar catálogo
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-start">
          <div className="space-y-4">
            {items.map((item) => {
              const lineSubtotal = item.precio * item.cantidad
              const atStockLimit = item.cantidad >= item.stock

              return (
                <Card
                  key={item.id_producto_color}
                  padding="none"
                  className="overflow-hidden"
                >
                  <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                    <Link
                      to={`/product/${item.id_producto}`}
                      className="h-28 w-28 shrink-0 overflow-hidden rounded-control border border-line bg-sand focus-visible:outline-none focus-visible:shadow-focus"
                      aria-label={`Ver ${item.nombre_producto}`}
                    >
                      {item.imagen_url ? (
                        <img
                          src={item.imagen_url}
                          alt={item.nombre_producto}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-200 hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-ink-muted">
                          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-cream font-display text-sm font-bold text-primary shadow-soft">
                            GS
                          </span>
                        </div>
                      )}
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            to={`/product/${item.id_producto}`}
                            className="line-clamp-2 font-display text-base font-semibold text-ink transition-colors hover:text-primary-dark dark:hover:text-primary sm:text-lg"
                          >
                            {item.nombre_producto}
                          </Link>
                          <div className="mt-1.5 flex flex-wrap items-center gap-2">
                            <Badge variant="neutral" size="sm">
                              {item.color ?? 'Color estándar'}
                            </Badge>
                            <Badge variant="neutral" size="sm">
                              Talla {item.talla ?? 'Única'}
                            </Badge>
                          </div>
                        </div>

                        <div className="text-left sm:text-right">
                          <Price amount={lineSubtotal} size="md" />
                          <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                            {formatCurrency(item.precio)} c/u
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <QuantityStepper
                            item={item}
                            onChange={(nextQuantity) =>
                              updateQuantity(
                                item.id_producto_color,
                                nextQuantity,
                              )
                            }
                          />
                          <span className="text-xs text-ink-muted">
                            {atStockLimit
                              ? `Máximo disponible (${item.stock})`
                              : `${item.stock} disponibles`}
                          </span>
                        </div>

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveItem(item)}
                          leftIcon={
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          }
                          className="text-danger hover:bg-danger/10"
                        >
                          Quitar
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24">
            <Card>
              <CardHeader>
                <CardTitle>Resumen del pedido</CardTitle>
              </CardHeader>

              <CardContent className="space-y-4">
                <dl className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-ink-muted">
                      Subtotal ({count}{' '}
                      {count === 1 ? 'artículo' : 'artículos'})
                    </dt>
                    <dd className="font-medium text-ink tabular-nums">
                      {formatCurrency(total)}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-ink-muted">Envío</dt>
                    <dd className="text-xs font-medium text-ink-muted">
                      Se calcula en el checkout
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-ink-muted">Descuentos y cupones</dt>
                    <dd className="text-xs font-medium text-ink-muted">
                      Aplicables al pagar
                    </dd>
                  </div>
                </dl>

                <div className="flex items-baseline justify-between gap-4 border-t border-line pt-4">
                  <span className="font-display text-base font-semibold text-ink">
                    Total estimado
                  </span>
                  <Price amount={total} size="lg" />
                </div>

                {!user && (
                  <p className="rounded-control border border-line bg-sand/40 px-3.5 py-2.5 text-xs leading-relaxed text-ink-muted">
                    Puedes ajustar tu carrito sin cuenta. Al continuar al pago
                    te pediremos iniciar sesión o crear tu cuenta.
                  </p>
                )}

                <div className="space-y-2.5 pt-1">
                  <Link
                    to="/checkout"
                    className={cn(
                      buttonBaseClasses,
                      buttonVariantClasses.primary,
                      'h-11 w-full px-5 text-sm',
                    )}
                  >
                    Continuar al checkout
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>

                  <Link
                    to="/catalog"
                    className={cn(
                      buttonBaseClasses,
                      buttonVariantClasses.secondary,
                      'h-10 w-full px-4 text-sm',
                    )}
                  >
                    Seguir comprando
                  </Link>
                </div>
              </CardContent>
            </Card>

            <Card variant="sand">
              <CardContent className="space-y-3 text-xs text-ink-muted">
                <div className="flex items-center gap-2.5">
                  <Truck
                    className="h-4 w-4 shrink-0 text-olive"
                    aria-hidden="true"
                  />
                  <span>Envíos a todo el país con seguimiento en línea.</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <RotateCcw
                    className="h-4 w-4 shrink-0 text-olive"
                    aria-hidden="true"
                  />
                  <span>Devoluciones dentro de los 30 días posteriores.</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <ShieldCheck
                    className="h-4 w-4 shrink-0 text-olive"
                    aria-hidden="true"
                  />
                  <span>Compra protegida y confirmación inmediata.</span>
                </div>
              </CardContent>
            </Card>
          </aside>
        </div>
      )}

      <ConfirmDialog
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={handleClearCart}
        title="Vaciar carrito"
        message="¿Seguro que quieres quitar todos los productos de tu carrito? Tendrás que agregarlos de nuevo para comprar."
        confirmLabel="Vaciar carrito"
        cancelLabel="Conservar productos"
      />
    </section>
  )
}

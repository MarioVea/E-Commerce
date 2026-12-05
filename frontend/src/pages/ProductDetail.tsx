import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Heart,
  PackageCheck,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react'
import { api } from '../services/api'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { useWishlist } from '../hooks/useWishlist'
import {
  Badge,
  Breadcrumbs,
  Button,
  ErrorState,
  IconButton,
  Price,
  Rating,
  Skeleton,
} from '../components/ui'
import { buttonBaseClasses, buttonVariantClasses } from '../components/ui/buttonStyles'
import { ReviewsSection } from '../components/reviews'
import { cn } from '../utils/cn'
import type { Product } from '../types'

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>()
  const { addItem } = useCart()
  const toast = useToast()
  const { isWishlisted, toggle, isUpdating } = useWishlist()

  const [selectedColorId, setSelectedColorId] = useState<number | null>(null)
  const [selectedTallaId, setSelectedTallaId] = useState<number | null>(null)
  const [cantidad, setCantidad] = useState(1)
  const [message, setMessage] = useState('')
  const [activeImage, setActiveImage] = useState<string | null>(null)

  const { data, isLoading, isError } = useQuery({
    queryKey: ['product', id],
    queryFn: async () => {
      const res = await api.get<Product>(`/products/${id}`)
      return res.data
    },
    enabled: Boolean(id),
  })

  const images = useMemo(() => {
    if (!data) return []
    return Array.from(
      new Set(
        [data.imagen_url, ...(data.galeria ?? [])].filter(
          (image): image is string => Boolean(image),
        ),
      ),
    )
  }, [data])

  useEffect(() => {
    setActiveImage(images[0] ?? null)
  }, [images])

  useEffect(() => {
    if (!data || data.variantes.length === 0) return

    const currentCombinationExists =
      selectedColorId !== null &&
      selectedTallaId !== null &&
      data.variantes.some(
        (item) =>
          item.id_color === selectedColorId && item.id_talla === selectedTallaId,
      )

    if (currentCombinationExists) return

    const firstAvailable =
      data.variantes.find((item) => item.disponible && item.stock > 0) ??
      data.variantes[0]

    setSelectedColorId(firstAvailable.id_color)
    setSelectedTallaId(firstAvailable.id_talla)
    setCantidad(1)
  }, [data, selectedColorId, selectedTallaId])

  const colors = useMemo(() => {
    if (!data) return []

    const unique = new Map<number, string>()
    for (const item of data.variantes) {
      if (!unique.has(item.id_color)) {
        unique.set(item.id_color, item.color ?? 'Color')
      }
    }

    return Array.from(unique, ([id, label]) => ({ id, label }))
  }, [data])

  const tallas = useMemo(() => {
    if (!data) return []

    const unique = new Map<number, string>()
    for (const item of data.variantes) {
      if (!unique.has(item.id_talla)) {
        unique.set(item.id_talla, item.talla ?? 'Única')
      }
    }

    return Array.from(unique, ([id, label]) => ({ id, label }))
  }, [data])

  const variant = useMemo(() => {
    if (!data || selectedColorId === null || selectedTallaId === null) {
      return null
    }

    return (
      data.variantes.find(
        (item) =>
          item.id_color === selectedColorId && item.id_talla === selectedTallaId,
      ) ?? null
    )
  }, [data, selectedColorId, selectedTallaId])

  const deliveryRange = useMemo(() => {
    const formatter = new Intl.DateTimeFormat('es-MX', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    })
    const start = new Date()
    start.setDate(start.getDate() + 3)
    const end = new Date()
    end.setDate(end.getDate() + 5)

    return {
      start: formatter.format(start),
      end: formatter.format(end),
    }
  }, [])

  useEffect(() => {
    if (!variant) return
    const max = Math.max(1, variant.stock)
    setCantidad((current) => Math.min(Math.max(1, current), max))
  }, [variant])

  if (isLoading) {
    return (
      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-2 lg:px-8">
        <Skeleton className="aspect-square w-full" />
        <div className="space-y-4">
          <Skeleton variant="text" className="w-1/3" />
          <Skeleton variant="text" className="h-10 w-3/4" />
          <Skeleton variant="text" className="w-1/2" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-12 w-48" />
        </div>
      </section>
    )
  }

  if (isError || !data) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <ErrorState
          title="Producto no encontrado"
          description="Puede que la gorra ya no esté disponible o el enlace sea incorrecto."
          action={
            <Link
              to="/catalog"
              className={cn(
                buttonBaseClasses,
                buttonVariantClasses.primary,
                'h-10 px-4 text-sm',
              )}
            >
              Volver al catálogo
            </Link>
          }
        />
      </section>
    )
  }

  const hasReviews = data.total_resenas > 0
  const hasStock = Boolean(variant && variant.stock > 0 && variant.disponible)
  const wishlisted = isWishlisted(data.id_producto)

  function handleColorSelect(colorId: number): void {
    if (!data) return

    const sameTalla = data.variantes.find(
      (item) =>
        item.id_color === colorId &&
        item.id_talla === selectedTallaId &&
        item.disponible &&
        item.stock > 0,
    )
    const firstAvailable =
      data.variantes.find(
        (item) =>
          item.id_color === colorId && item.disponible && item.stock > 0,
      ) ?? data.variantes.find((item) => item.id_color === colorId)

    setSelectedColorId(colorId)
    setSelectedTallaId(sameTalla?.id_talla ?? firstAvailable?.id_talla ?? null)
    setCantidad(1)
    setMessage('')
  }

  function handleTallaSelect(tallaId: number): void {
    setSelectedTallaId(tallaId)
    setCantidad(1)
    setMessage('')
  }

  function handleAdd() {
    if (!data || !variant) {
      setMessage('Selecciona una variante para continuar.')
      return
    }

    if (variant.stock <= 0 || !variant.disponible) {
      setMessage('Esta variante está agotada.')
      return
    }

    addItem(
      {
        id_producto_color: variant.id_producto_color,
        id_producto: data.id_producto,
        nombre_producto: data.nombre_producto,
        color: variant.color,
        talla: variant.talla,
        precio: variant.precio_venta,
        imagen_url: data.imagen_url,
        stock: variant.stock,
      },
      cantidad,
    )
    setMessage('')
    toast.success(
      'Agregado al carrito',
      `${data.nombre_producto} · ${variant.color ?? 'Color'} / ${
        variant.talla ?? 'Única'
      }`,
    )
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Breadcrumbs
        items={[
          { label: 'Inicio', to: '/' },
          { label: 'Catálogo', to: '/catalog' },
          ...(data.tipo
            ? [
                {
                  label: data.tipo,
                  to: `/catalog/${encodeURIComponent(data.tipo)}`,
                },
              ]
            : []),
          { label: data.nombre_producto },
        ]}
      />

      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-12">
        {/* Galería */}
        <div>
          <div className="relative overflow-hidden rounded-panel border border-line bg-sand shadow-card">
            {activeImage ? (
              <img
                src={activeImage}
                alt={data.nombre_producto}
                className="aspect-square w-full object-cover"
              />
            ) : (
              <div className="flex aspect-square w-full flex-col items-center justify-center gap-3 bg-sand/80 text-ink-muted">
                <span className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-cream font-display text-2xl font-bold text-primary shadow-soft">
                  GS
                </span>
                <span className="text-sm font-medium uppercase tracking-wider">
                  Imagen próximamente
                </span>
              </div>
            )}

            <div className="absolute left-4 top-4 flex flex-col gap-2">
              {!data.disponible && <Badge variant="danger">Agotado</Badge>}
              {data.disponible && hasReviews && (
                <Badge variant="primary">Favorito</Badge>
              )}
            </div>
          </div>

          {images.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-5">
              {images.map((image, index) => {
                const isActive = image === activeImage
                return (
                  <button
                    key={image}
                    type="button"
                    onClick={() => setActiveImage(image)}
                    aria-label={`Ver imagen ${index + 1} de ${
                      data.nombre_producto
                    }`}
                    aria-pressed={isActive}
                    className={cn(
                      'aspect-square overflow-hidden rounded-control border-2 bg-sand transition-colors',
                      isActive
                        ? 'border-primary'
                        : 'border-line hover:border-primary/50',
                    )}
                  >
                    <img
                      src={image}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Información */}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {data.tipo && <Badge variant="olive">{data.tipo}</Badge>}
            {data.marca && <Badge variant="neutral">{data.marca}</Badge>}
            {!data.disponible && <Badge variant="danger">Agotado</Badge>}
          </div>

          <div className="mt-4 flex items-start justify-between gap-3">
            <h1 className="font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
              {data.nombre_producto}
            </h1>
            <IconButton
              label={
                wishlisted
                  ? 'Quitar de la lista de deseos'
                  : 'Agregar a la lista de deseos'
              }
              onClick={() => toggle(data)}
              disabled={isUpdating}
              aria-pressed={wishlisted}
              className={cn(
                'mt-1 border border-line bg-cream shadow-soft',
                wishlisted && 'text-primary',
              )}
            >
              <Heart
                className={cn('h-5 w-5', wishlisted && 'fill-primary')}
                aria-hidden="true"
              />
            </IconButton>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-4">
            {hasReviews ? (
              <Rating
                value={data.calificacion_promedio}
                count={data.total_resenas}
                size="md"
              />
            ) : (
              <span className="text-sm text-ink-muted">
                Sin reseñas todavía
              </span>
            )}
            <span className="text-sm text-ink-muted">
              {data.stock > 0
                ? `${data.stock} unidades disponibles`
                : 'Sin stock'}
            </span>
          </div>

          <div className="mt-5">
            <Price
              amount={variant?.precio_venta ?? data.precio}
              size="lg"
              className="text-primary-dark dark:text-primary"
            />
          </div>

          {data.descripcion_producto && (
            <p className="mt-5 text-sm leading-relaxed text-ink-muted sm:text-base">
              {data.descripcion_producto}
            </p>
          )}

          {/* Variantes */}
          {data.variantes.length > 0 ? (
            <div className="mt-7 space-y-6">
              <fieldset>
                <legend className="text-sm font-semibold text-ink">
                  Color
                  {selectedColorId !== null && (
                    <span className="ml-1.5 font-normal text-ink-muted">
                      ·{' '}
                      {
                        colors.find((color) => color.id === selectedColorId)
                          ?.label
                      }
                    </span>
                  )}
                </legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {colors.map((color) => {
                    const isSelected = color.id === selectedColorId
                    const isAvailable = data.variantes.some(
                      (item) =>
                        item.id_color === color.id &&
                        item.disponible &&
                        item.stock > 0,
                    )

                    return (
                      <button
                        key={color.id}
                        type="button"
                        onClick={() => handleColorSelect(color.id)}
                        disabled={!isAvailable}
                        aria-pressed={isSelected}
                        className={cn(
                          'rounded-control border px-4 py-2.5 text-sm font-medium transition-colors',
                          isSelected
                            ? 'border-primary bg-primary/10 text-primary-dark dark:text-primary'
                            : 'border-line bg-cream text-ink hover:border-primary/50',
                          !isAvailable &&
                            'cursor-not-allowed line-through opacity-50 hover:border-line',
                        )}
                      >
                        {color.label}
                        {!isAvailable ? ' · Agotado' : ''}
                      </button>
                    )
                  })}
                </div>
              </fieldset>

              <fieldset>
                <legend className="text-sm font-semibold text-ink">
                  Talla
                  {selectedTallaId !== null && (
                    <span className="ml-1.5 font-normal text-ink-muted">
                      ·{' '}
                      {
                        tallas.find((talla) => talla.id === selectedTallaId)
                          ?.label
                      }
                    </span>
                  )}
                </legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {tallas.map((talla) => {
                    const matching = data.variantes.find(
                      (item) =>
                        item.id_color === selectedColorId &&
                        item.id_talla === talla.id,
                    )
                    const exists = Boolean(matching)
                    const isAvailable = Boolean(
                      matching && matching.disponible && matching.stock > 0,
                    )
                    const isSelected = talla.id === selectedTallaId

                    return (
                      <button
                        key={talla.id}
                        type="button"
                        onClick={() => handleTallaSelect(talla.id)}
                        disabled={!isAvailable}
                        aria-pressed={isSelected}
                        className={cn(
                          'min-w-[3.25rem] rounded-control border px-3.5 py-2.5 text-sm font-medium transition-colors',
                          isSelected
                            ? 'border-primary bg-primary/10 text-primary-dark dark:text-primary'
                            : 'border-line bg-cream text-ink hover:border-primary/50',
                          !isAvailable &&
                            'cursor-not-allowed opacity-50 hover:border-line',
                        )}
                        title={
                          !exists
                            ? 'Esta talla no existe para el color seleccionado'
                            : !isAvailable
                              ? 'Talla agotada para el color seleccionado'
                              : undefined
                        }
                      >
                        {talla.label}
                      </button>
                    )
                  })}
                </div>
              </fieldset>

              <div
                aria-live="polite"
                className="rounded-control border border-line bg-sand/50 px-4 py-3 text-sm"
              >
                {variant ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-ink-muted">
                      Combinación seleccionada:{' '}
                      <span className="font-medium text-ink">
                        {variant.color ?? 'Color'} /{' '}
                        {variant.talla ?? 'Única'}
                      </span>
                    </span>
                    {hasStock ? (
                      <span className="font-medium text-success">
                        {variant.stock}{' '}
                        {variant.stock === 1
                          ? 'unidad disponible'
                          : 'unidades disponibles'}
                      </span>
                    ) : (
                      <span className="font-medium text-danger">Agotado</span>
                    )}
                  </div>
                ) : (
                  <span className="text-danger">
                    Esa combinación no está disponible. Elige otro color o
                    talla.
                  </span>
                )}
              </div>
            </div>
          ) : (
            <p className="mt-6 text-sm text-danger">
              Producto sin variantes registradas.
            </p>
          )}

          {/* Cantidad y compra */}
          <div className="mt-7 flex flex-wrap items-end gap-4">
            <div>
              <label
                htmlFor="producto-cantidad"
                className="text-sm font-medium text-ink"
              >
                Cantidad
              </label>
              <div className="mt-1.5 inline-flex items-stretch overflow-hidden rounded-control border border-line bg-cream">
                <button
                  type="button"
                  onClick={() =>
                    setCantidad((current) => Math.max(1, current - 1))
                  }
                  disabled={!hasStock || cantidad <= 1}
                  aria-label="Disminuir cantidad"
                  className="inline-flex h-10 w-10 items-center justify-center text-lg font-semibold text-ink transition-colors hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40"
                >
                  −
                </button>
                <input
                  id="producto-cantidad"
                  type="number"
                  min={1}
                  max={hasStock ? variant?.stock ?? 1 : 1}
                  value={cantidad}
                  disabled={!hasStock}
                  onChange={(event) => {
                    const next = Number(event.target.value)
                    const max = Math.max(1, variant?.stock ?? 1)
                    setCantidad(
                      Number.isFinite(next)
                        ? Math.min(Math.max(1, Math.trunc(next)), max)
                        : 1,
                    )
                  }}
                  className="h-10 w-14 border-x border-line bg-cream text-center text-sm text-ink focus-visible:outline-none focus-visible:shadow-focus disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() =>
                    setCantidad((current) =>
                      Math.min(
                        current + 1,
                        Math.max(1, variant?.stock ?? 1),
                      ),
                    )
                  }
                  disabled={
                    !hasStock || cantidad >= Math.max(1, variant?.stock ?? 1)
                  }
                  aria-label="Aumentar cantidad"
                  className="inline-flex h-10 w-10 items-center justify-center text-lg font-semibold text-ink transition-colors hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>

            <Button
              size="lg"
              onClick={handleAdd}
              disabled={!hasStock}
              leftIcon={<ShoppingBag className="h-5 w-5" aria-hidden="true" />}
              className="flex-1 sm:flex-none"
            >
              {hasStock ? 'Agregar al carrito' : 'Producto agotado'}
            </Button>
          </div>

          {/* Entrega y confianza */}
          <div className="mt-6 divide-y divide-line rounded-card border border-line bg-cream shadow-soft">
            <div className="flex items-start gap-3 px-4 py-3.5">
              <Truck
                className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">
                  Entrega estimada
                </p>
                <p className="mt-0.5 text-sm leading-relaxed text-ink-muted">
                  {hasStock ? (
                    <>
                      Recíbelo entre el{' '}
                      <span className="font-medium text-ink">
                        {deliveryRange.start}
                      </span>{' '}
                      y el{' '}
                      <span className="font-medium text-ink">
                        {deliveryRange.end}
                      </span>
                      .
                    </>
                  ) : (
                    'Vuelve pronto: estamos reponiendo este modelo.'
                  )}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Envío gratis en compras desde $999 MXN.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 px-4 py-3.5">
              <PackageCheck
                className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">
                  Disponibilidad
                </p>
                <p className="mt-0.5 flex items-center gap-2 text-sm leading-relaxed text-ink-muted">
                  <span
                    className={cn(
                      'inline-block h-2 w-2 shrink-0 rounded-full',
                      hasStock ? 'bg-success' : 'bg-danger',
                    )}
                    aria-hidden="true"
                  />
                  {hasStock
                    ? `Disponible · ${variant?.stock} ${
                        variant?.stock === 1 ? 'unidad' : 'unidades'
                      } listas para enviarse`
                    : 'Agotado por el momento'}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  {variant
                    ? `${variant.color ?? 'Color'} / ${
                        variant.talla ?? 'Única'
                      } seleccionado`
                    : 'Selecciona color y talla para confirmar el stock.'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 px-4 py-3.5">
              <ShieldCheck
                className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">
                  Compra protegida
                </p>
                <p className="mt-0.5 text-sm leading-relaxed text-ink-muted">
                  Pago seguro y datos cifrados en todo el proceso.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 px-4 py-3.5">
              <RotateCcw
                className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">
                  Devoluciones fáciles
                </p>
                <p className="mt-0.5 text-sm leading-relaxed text-ink-muted">
                  Tienes 30 días para cambiar o devolver tu pedido.
                </p>
              </div>
            </div>
          </div>

          {message && (
            <p role="alert" className="mt-3 text-sm text-danger">
              {message}
            </p>
          )}

          <Link
            to="/cart"
            className="mt-4 inline-block text-sm font-medium text-primary-dark underline underline-offset-4 hover:text-primary dark:text-primary"
          >
            Ir al carrito
          </Link>
        </div>
      </div>

      <ReviewsSection productId={data.id_producto} />
    </section>
  )
}

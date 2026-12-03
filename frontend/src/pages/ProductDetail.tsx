import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ShoppingBag } from 'lucide-react'
import { api } from '../services/api'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import {
  Badge,
  Breadcrumbs,
  Button,
  ErrorState,
  Price,
  Rating,
  Skeleton,
} from '../components/ui'
import { buttonBaseClasses, buttonVariantClasses } from '../components/ui/buttonStyles'
import { cn } from '../utils/cn'
import type { Product } from '../types'

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>()
  const { addItem } = useCart()
  const toast = useToast()

  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null)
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
    if (data && data.variantes.length > 0 && selectedVariantId === null) {
      const firstAvailable = data.variantes.find(
        (variant) => variant.disponible && variant.stock > 0,
      )
      setSelectedVariantId(
        firstAvailable?.id_producto_color ??
          data.variantes[0].id_producto_color,
      )
    }
  }, [data, selectedVariantId])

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

  const variant = data.variantes.find(
    (item) => item.id_producto_color === selectedVariantId,
  )
  const hasReviews = data.total_resenas > 0
  const hasStock = Boolean(variant && variant.stock > 0 && variant.disponible)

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

          <h1 className="mt-4 font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
            {data.nombre_producto}
          </h1>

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
            <div className="mt-7">
              <p className="text-sm font-semibold text-ink">
                Elige color y talla
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {data.variantes.map((item) => {
                  const isSelected =
                    item.id_producto_color === selectedVariantId
                  const isUnavailable = item.stock <= 0 || !item.disponible

                  return (
                    <button
                      key={item.id_producto_color}
                      type="button"
                      onClick={() => {
                        setSelectedVariantId(item.id_producto_color)
                        setMessage('')
                      }}
                      aria-pressed={isSelected}
                      className={cn(
                        'rounded-control border px-4 py-2.5 text-sm font-medium transition-colors',
                        isSelected
                          ? 'border-primary bg-primary/10 text-primary-dark dark:text-primary'
                          : 'border-line bg-cream text-ink hover:border-primary/50',
                        isUnavailable && 'opacity-50',
                      )}
                    >
                      {item.color ?? 'Color'} / {item.talla ?? 'Única'}
                      {isUnavailable ? ' · Agotado' : ''}
                    </button>
                  )
                })}
              </div>
              {variant && (
                <p className="mt-3 text-sm text-ink-muted">
                  Stock de esta variante: {variant.stock}
                </p>
              )}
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
              <input
                id="producto-cantidad"
                type="number"
                min={1}
                max={variant?.stock ?? 1}
                value={cantidad}
                onChange={(event) =>
                  setCantidad(Math.max(1, Number(event.target.value)))
                }
                className="mt-1.5 h-10 w-24 rounded-control border border-line bg-cream px-3 text-sm text-ink focus:border-primary focus:outline-none focus:shadow-focus"
              />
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
    </section>
  )
}

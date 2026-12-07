import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ImageOff } from 'lucide-react'
import { cn } from '../../utils/cn'

export type SmartImageStatus = 'loading' | 'loaded' | 'error'

export interface SmartImageProps {
  /** URL de la imagen. Si falta o falla, se muestra el respaldo. */
  src?: string | null
  /** Texto alternativo. Usa cadena vacía si la imagen es decorativa. */
  alt: string
  /** Clases aplicadas directamente a la etiqueta `img`. */
  className?: string
  /** Clases aplicadas al contenedor que reserva el espacio de la imagen. */
  wrapperClassName?: string
  /** Contenido a mostrar cuando no hay URL o la carga falla. */
  fallback?: ReactNode
  /** Prioriza la descarga (útil para la imagen principal del hero o detalle). */
  priority?: boolean
  /** Muestra un esqueleto animado mientras la imagen carga. */
  showSkeleton?: boolean
  /** Callback opcional cuando la imagen no se puede cargar. */
  onError?: () => void
  /** Callback opcional cuando la imagen termina de cargar. */
  onLoad?: () => void
}

const DEFAULT_FALLBACK = (
  <span className="flex h-full w-full flex-col items-center justify-center gap-1 bg-sand/80 px-2 text-center text-ink-muted">
    <ImageOff className="h-5 w-5" aria-hidden="true" />
    <span className="text-[10px] font-medium uppercase tracking-wider">
      Sin imagen
    </span>
  </span>
)

/**
 * Imagen con carga diferida, transición de aparición y respaldo visual.
 * Evita espacios rotos cuando la URL falta o la descarga falla.
 */
export function SmartImage({
  src,
  alt,
  className,
  wrapperClassName,
  fallback,
  priority = false,
  showSkeleton = true,
  onError,
  onLoad,
}: SmartImageProps) {
  const imageRef = useRef<HTMLImageElement>(null)
  const [status, setStatus] = useState<SmartImageStatus>(
    src ? 'loading' : 'error',
  )

  useEffect(() => {
    if (!src) {
      setStatus('error')
      return
    }

    setStatus('loading')

    // Si la imagen ya estaba en caché, el evento load puede haberse perdido.
    const image = imageRef.current
    if (image?.complete) {
      if (image.naturalWidth > 0) {
        setStatus('loaded')
      } else {
        setStatus('error')
      }
    }
  }, [src])

  const isDecorative = alt.trim() === ''

  return (
    <span
      className={cn('relative block h-full w-full', wrapperClassName)}
    >
      {src && status !== 'error' ? (
        <img
          ref={imageRef}
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          className={cn(
            'h-full w-full object-cover transition-opacity duration-300',
            status === 'loaded' ? 'opacity-100' : 'opacity-0',
            className,
          )}
          onLoad={() => {
            setStatus('loaded')
            onLoad?.()
          }}
          onError={() => {
            setStatus('error')
            onError?.()
          }}
        />
      ) : null}

      {src && status === 'loading' && showSkeleton ? (
        <span
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-sand/90"
        />
      ) : null}

      {status === 'error' ? (
        fallback ? (
          <span className="flex h-full w-full">{fallback}</span>
        ) : isDecorative ? (
          <span aria-hidden="true" className="flex h-full w-full">
            {DEFAULT_FALLBACK}
          </span>
        ) : (
          <span
            role="img"
            aria-label={`${alt} — imagen no disponible`}
            className="flex h-full w-full"
          >
            {DEFAULT_FALLBACK}
          </span>
        )
      ) : null}
    </span>
  )
}

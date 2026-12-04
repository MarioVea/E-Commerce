import { Link } from 'react-router-dom'
import { buttonBaseClasses, buttonVariantClasses } from '../components/ui/buttonStyles'
import { cn } from '../utils/cn'

/**
 * Página 404 con salidas claras hacia el inicio y el catálogo.
 */
export default function NotFound() {
  return (
    <section className="mx-auto flex max-w-3xl flex-col items-center px-4 py-16 text-center sm:px-6 sm:py-24">
      <p className="font-display text-6xl font-bold tracking-tight text-primary sm:text-8xl">
        404
      </p>
      <h1 className="mt-4 font-display text-2xl font-bold text-ink sm:text-3xl">
        Página no encontrada
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted sm:text-base">
        La dirección que buscas no existe o cambió de lugar. Revisa el
        enlace o continúa explorando la tienda.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className={cn(
            buttonBaseClasses,
            buttonVariantClasses.primary,
            'h-10 px-4 text-sm',
          )}
        >
          Volver al inicio
        </Link>
        <Link
          to="/catalog"
          className={cn(
            buttonBaseClasses,
            buttonVariantClasses.secondary,
            'h-10 px-4 text-sm',
          )}
        >
          Ver catálogo
        </Link>
      </div>
    </section>
  )
}

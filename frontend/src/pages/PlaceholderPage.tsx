import { Link } from 'react-router-dom'
import { EmptyState } from '../components/ui'
import { buttonBaseClasses, buttonVariantClasses } from '../components/ui/buttonStyles'
import { cn } from '../utils/cn'

export interface PlaceholderPageProps {
  title: string
  description?: string
  backTo?: string
  backLabel?: string
}

/**
 * Sección pendiente de una fase posterior del rediseño.
 * Mantiene la navegación completa mientras cada RF se implementa.
 */
export default function PlaceholderPage({
  title,
  description,
  backTo = '/',
  backLabel = 'Volver al inicio',
}: PlaceholderPageProps) {
  return (
    <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
        Próximamente
      </p>
      <h1 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">
        {title}
      </h1>

      <EmptyState
        className="mt-8"
        title="Estamos preparando esta sección"
        description={
          description ??
          'Muy pronto podrás gestionar esta sección desde aquí.'
        }
        action={
          <Link
            to={backTo}
            className={cn(
              buttonBaseClasses,
              buttonVariantClasses.primary,
              'h-10 px-4 text-sm',
            )}
          >
            {backLabel}
          </Link>
        }
      />
    </section>
  )
}

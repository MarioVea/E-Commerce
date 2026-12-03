import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { cn } from '../../utils/cn'
import { IconButton } from './IconButton'

export type ToastVariant = 'success' | 'error' | 'warning' | 'info'

export interface ToastItem {
  id: string
  title: string
  description?: string
  variant: ToastVariant
}

interface ToastViewportProps {
  toasts: ToastItem[]
  onDismiss: (id: string) => void
}

const variantConfig: Record<
  ToastVariant,
  {
    icon: typeof Info
    accentClass: string
    iconClass: string
  }
> = {
  success: {
    icon: CheckCircle2,
    accentClass: 'border-l-success',
    iconClass: 'text-success',
  },
  error: {
    icon: AlertCircle,
    accentClass: 'border-l-danger',
    iconClass: 'text-danger',
  },
  warning: {
    icon: AlertTriangle,
    accentClass: 'border-l-warning',
    iconClass: 'text-warning',
  },
  info: {
    icon: Info,
    accentClass: 'border-l-olive',
    iconClass: 'text-olive',
  },
}

/**
 * Contenedor flotante de notificaciones temporales en la esquina inferior derecha.
 */
export function ToastViewport({ toasts, onDismiss }: ToastViewportProps) {
  if (toasts.length === 0) return null

  return (
    <div
      aria-live="polite"
      aria-label="Notificaciones"
      className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2.5 pl-4 sm:bottom-6 sm:right-6"
    >
      {toasts.map((item) => {
        const config = variantConfig[item.variant]
        const Icon = config.icon

        return (
          <div
            key={item.id}
            role={item.variant === 'error' ? 'alert' : 'status'}
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-card border border-line border-l-4 bg-cream p-4 text-ink shadow-elevated',
              config.accentClass,
            )}
          >
            <Icon
              className={cn('mt-0.5 h-5 w-5 shrink-0', config.iconClass)}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-snug text-ink">
                {item.title}
              </p>
              {item.description && (
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  {item.description}
                </p>
              )}
            </div>
            <IconButton
              label="Cerrar notificación"
              size="sm"
              onClick={() => onDismiss(item.id)}
              className="-mr-1 -mt-1 h-7 w-7"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </IconButton>
          </div>
        )
      })}
    </div>
  )
}

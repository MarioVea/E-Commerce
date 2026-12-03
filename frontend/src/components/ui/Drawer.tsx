import { useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '../../utils/cn'
import { IconButton } from './IconButton'
import { useOverlayDialog } from './useOverlayDialog'

export type DrawerSide = 'left' | 'right'
export type DrawerSize = 'sm' | 'md' | 'lg'

export interface DrawerProps {
  open: boolean
  onClose: () => void
  title?: string
  description?: string
  side?: DrawerSide
  size?: DrawerSize
  footer?: ReactNode
  closeOnBackdrop?: boolean
  disableEscape?: boolean
  className?: string
  children: ReactNode
}

const drawerSizeClasses: Record<DrawerSize, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
}

/**
 * Panel lateral deslizable accesible para carrito, filtros y navegación móvil.
 */
export function Drawer({
  open,
  onClose,
  title,
  description,
  side = 'right',
  size = 'md',
  footer,
  closeOnBackdrop = true,
  disableEscape = false,
  className,
  children,
}: DrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const descriptionId = useId()

  useOverlayDialog({
    open,
    onClose,
    containerRef: panelRef,
    disableEscape,
  })

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      className={cn(
        'fixed inset-0 z-50 flex',
        side === 'right' ? 'justify-end' : 'justify-start',
      )}
      role="presentation"
    >
      <div
        className="fixed inset-0 bg-ink/50 backdrop-blur-[2px] transition-opacity"
        aria-hidden="true"
        onClick={closeOnBackdrop ? onClose : undefined}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={cn(
          'relative z-10 flex h-full w-full flex-col bg-cream text-ink shadow-elevated focus:outline-none',
          side === 'right' ? 'border-l border-line' : 'border-r border-line',
          drawerSizeClasses[size],
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            {title && (
              <h2
                id={titleId}
                className="font-display text-lg font-semibold text-ink"
              >
                {title}
              </h2>
            )}
            {description && (
              <p id={descriptionId} className="mt-1 text-sm text-ink-muted">
                {description}
              </p>
            )}
          </div>
          <IconButton
            label="Cerrar panel"
            size="sm"
            onClick={onClose}
            className="-mr-1 -mt-1"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </IconButton>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="border-t border-line px-5 py-4">{footer}</div>
        )}
      </div>
    </div>,
    document.body,
  )
}

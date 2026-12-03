import { useEffect, type RefObject } from 'react'

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

interface UseOverlayDialogOptions {
  open: boolean
  onClose: () => void
  containerRef: RefObject<HTMLElement | null>
  disableEscape?: boolean
}

/**
 * Gestiona bloqueo de scroll, cierre con Escape y trampa/restauración de foco.
 */
export function useOverlayDialog({
  open,
  onClose,
  containerRef,
  disableEscape = false,
}: UseOverlayDialogOptions): void {
  useEffect(() => {
    if (!open) return

    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const container = containerRef.current
    if (container) {
      const focusables = container.querySelectorAll<HTMLElement>(
        FOCUSABLE_SELECTOR,
      )
      const target = focusables[0] ?? container
      target.focus()
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !disableEscape) {
        event.stopPropagation()
        onClose()
        return
      }

      if (event.key !== 'Tab' || !containerRef.current) return

      const focusables = Array.from(
        containerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      )
      if (focusables.length === 0) {
        event.preventDefault()
        containerRef.current.focus()
        return
      }

      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      const active = document.activeElement

      if (event.shiftKey && (active === first || active === containerRef.current)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previousFocus?.focus()
    }
  }, [open, onClose, containerRef, disableEscape])
}

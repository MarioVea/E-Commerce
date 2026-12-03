import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  ToastViewport,
  type ToastItem,
  type ToastVariant,
} from '../components/ui/Toast'

export interface ShowToastOptions {
  title: string
  description?: string
  variant?: ToastVariant
  durationMs?: number
}

interface ToastContextValue {
  show: (options: ShowToastOptions) => string
  success: (title: string, description?: string) => string
  error: (title: string, description?: string) => string
  warning: (title: string, description?: string) => string
  info: (title: string, description?: string) => string
  dismiss: (id: string) => void
}

const DEFAULT_DURATION_MS = 4500

const ToastContext = createContext<ToastContextValue | undefined>(undefined)

/**
 * Proveedor global de notificaciones Toast.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const timersRef = useRef<Map<string, number>>(new Map())

  const dismiss = useCallback((id: string) => {
    const timer = timersRef.current.get(id)
    if (timer !== undefined) {
      window.clearTimeout(timer)
      timersRef.current.delete(id)
    }
    setToasts((current) => current.filter((item) => item.id !== id))
  }, [])

  const show = useCallback(
    ({
      title,
      description,
      variant = 'info',
      durationMs = DEFAULT_DURATION_MS,
    }: ShowToastOptions): string => {
      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

      setToasts((current) => [...current, { id, title, description, variant }])

      if (durationMs > 0) {
        const timer = window.setTimeout(() => {
          dismiss(id)
        }, durationMs)
        timersRef.current.set(id, timer)
      }

      return id
    },
    [dismiss],
  )

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer))
      timers.clear()
    }
  }, [])

  const value = useMemo<ToastContextValue>(
    () => ({
      show,
      dismiss,
      success: (title, description) =>
        show({ title, description, variant: 'success' }),
      error: (title, description) =>
        show({ title, description, variant: 'error' }),
      warning: (title, description) =>
        show({ title, description, variant: 'warning' }),
      info: (title, description) =>
        show({ title, description, variant: 'info' }),
    }),
    [show, dismiss],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  )
}

/**
 * Hook para mostrar y cerrar notificaciones Toast desde cualquier componente.
 */
export function useToast(): ToastContextValue {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast debe usarse dentro de ToastProvider')
  }
  return context
}

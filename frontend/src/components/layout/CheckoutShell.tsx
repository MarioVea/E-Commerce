import type { ReactNode } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { ArrowLeft, Lock } from 'lucide-react'
import { SkipLink } from '../ui'

export interface CheckoutShellProps {
  children?: ReactNode
}

/**
 * Shell minimalista para el flujo de checkout sin distracciones.
 */
export function CheckoutShell({ children }: CheckoutShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <SkipLink />
      {/* Cabecera minimalista */}
      <header className="border-b border-line bg-cream/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            to="/cart"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Volver al carrito</span>
          </Link>

          <Link
            to="/"
            className="flex items-center gap-2 font-display text-base font-bold tracking-tight text-ink sm:text-lg"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-control bg-primary text-xs font-bold text-cream shadow-soft">
              GS
            </span>
            <span className="hidden sm:inline">Gorras Store</span>
          </Link>

          <div className="inline-flex items-center gap-1.5 rounded-pill bg-olive/10 px-3 py-1 text-xs font-medium text-olive">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Compra segura</span>
          </div>
        </div>
      </header>

      {/* Contenido del checkout */}
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10 lg:px-8"
      >
        {children ?? <Outlet />}
      </main>

      {/* Pie compacto */}
      <footer className="border-t border-line bg-sand/40 px-4 py-4 text-center text-xs text-ink-muted">
        <p>
          ¿Tienes dudas con tu pedido?{' '}
          <Link
            to="/support"
            className="font-medium text-ink underline underline-offset-2 hover:text-primary"
          >
            Contactar a soporte
          </Link>
        </p>
      </footer>
    </div>
  )
}

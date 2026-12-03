import { Link } from 'react-router-dom'
import { RotateCcw, ShieldCheck, Truck } from 'lucide-react'

const trustSignals = [
  {
    icon: Truck,
    title: 'Envíos a todo el país',
    description: 'Despacho rápido y rastreo en tiempo real',
  },
  {
    icon: RotateCcw,
    title: 'Devoluciones en 30 días',
    description: 'Cambios sencillos y reembolsos claros',
  },
  {
    icon: ShieldCheck,
    title: 'Pago seguro',
    description: 'Tus datos y transacciones protegidos',
  },
]

const shopLinks = [
  { to: '/', label: 'Inicio' },
  { to: '/catalog', label: 'Catálogo completo' },
  { to: '/cart', label: 'Carrito de compras' },
  { to: '/account/wishlist', label: 'Lista de deseos' },
]

const accountLinks = [
  { to: '/account/profile', label: 'Mi perfil' },
  { to: '/account/orders', label: 'Historial de pedidos' },
  { to: '/account/addresses', label: 'Mis direcciones' },
  { to: '/account/returns', label: 'Devoluciones' },
]

const supportLinks = [
  { to: '/support', label: 'Contactar a soporte' },
  { to: '/account/support', label: 'Mis solicitudes' },
  { to: '/login', label: 'Iniciar sesión' },
  { to: '/register', label: 'Crear cuenta' },
]

/**
 * Pie de página de la tienda con señales de confianza y enlaces principales.
 */
export function Footer() {
  return (
    <footer className="border-t border-line bg-sand/60 text-ink">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Señales de confianza */}
        <div className="grid grid-cols-1 gap-4 border-b border-line pb-8 sm:grid-cols-3">
          {trustSignals.map((signal) => {
            const Icon = signal.icon
            return (
              <div
                key={signal.title}
                className="flex items-start gap-3 rounded-card border border-line bg-cream/80 p-4"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-olive/15 text-olive">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-display text-sm font-semibold text-ink">
                    {signal.title}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {signal.description}
                  </p>
                </div>
              </div>
            )
          })}
        </div>

        {/* Columnas de navegación */}
        <div className="grid grid-cols-1 gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-2 font-display text-lg font-bold tracking-tight text-ink"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-control bg-primary text-sm font-bold text-cream shadow-soft">
                GS
              </span>
              <span>Gorras Store</span>
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-ink-muted">
              Gorras urbanas y streetwear curadas para el uso diario. Diseños
              auténticos, stock real y atención directa.
            </p>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-ink">
              Tienda
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              {shopLinks.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-ink-muted transition-colors hover:text-ink"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-ink">
              Mi cuenta
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              {accountLinks.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-ink-muted transition-colors hover:text-ink"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-ink">
              Ayuda
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              {supportLinks.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-ink-muted transition-colors hover:text-ink"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Pie legal */}
        <div className="flex flex-col items-start justify-between gap-2 border-t border-line pt-6 text-xs text-ink-muted sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} Gorras Store. Todos los derechos
            reservados.
          </p>
          <p>Precios expresados en MXN</p>
        </div>
      </div>
    </footer>
  )
}

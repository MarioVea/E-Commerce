import {
  Heart,
  LifeBuoy,
  LogOut,
  MapPin,
  Package,
  RotateCcw,
  User as UserIcon,
} from 'lucide-react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { cn } from '../../utils/cn'
import { Avatar, Breadcrumbs, Button } from '../ui'
import { buttonBaseClasses, buttonVariantClasses } from '../ui/buttonStyles'

const accountLinks = [
  { to: '/account/profile', label: 'Mi perfil', icon: UserIcon, end: true },
  { to: '/account/orders', label: 'Mis pedidos', icon: Package, end: false },
  { to: '/account/addresses', label: 'Mis direcciones', icon: MapPin, end: false },
  { to: '/account/returns', label: 'Devoluciones', icon: RotateCcw, end: false },
  { to: '/account/wishlist', label: 'Lista de deseos', icon: Heart, end: false },
  { to: '/account/support', label: 'Mis solicitudes', icon: LifeBuoy, end: false },
]

/**
 * Layout del área de cuenta con cabecera de usuario y navegación lateral.
 */
export function AccountLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const profile = user?.profile
  const displayName = profile
    ? [profile.nombre, profile.primer_apellido].filter(Boolean).join(' ')
    : user?.fullName ?? user?.email ?? 'Mi cuenta'

  function handleLogout(): void {
    logout()
    navigate('/')
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Breadcrumbs
        items={[{ label: 'Inicio', to: '/' }, { label: 'Mi cuenta' }]}
      />

      <header className="mt-5 overflow-hidden rounded-panel border border-line bg-cream shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-6">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar name={displayName} size="lg" />
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
                Mi cuenta
              </p>
              <h1 className="mt-1 truncate font-display text-2xl font-bold text-ink sm:text-3xl">
                {displayName}
              </h1>
              {user?.email && (
                <p className="mt-0.5 truncate text-sm text-ink-muted">
                  {user.email}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/catalog"
              className={cn(
                buttonBaseClasses,
                buttonVariantClasses.secondary,
                'h-10 px-4 text-sm',
              )}
            >
              Seguir comprando
            </Link>
            <Button
              variant="ghost"
              onClick={handleLogout}
              leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
            >
              Cerrar sesión
            </Button>
          </div>
        </div>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start">
        <aside>
          <nav
            aria-label="Navegación de mi cuenta"
            className="rounded-card border border-line bg-cream p-2 shadow-soft"
          >
            <ul className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
              {accountLinks.map((item) => {
                const Icon = item.icon
                return (
                  <li key={item.to} className="min-w-max lg:min-w-0">
                    <NavLink
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2.5 rounded-control px-3 py-2.5 text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-primary/10 text-primary-dark dark:text-primary'
                            : 'text-ink-muted hover:bg-sand hover:text-ink',
                        )
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {item.label}
                    </NavLink>
                  </li>
                )
              })}
            </ul>
          </nav>

          <div className="mt-4 hidden rounded-card border border-line bg-sand/40 p-4 lg:block">
            <p className="text-sm font-semibold text-ink">¿Necesitas ayuda?</p>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Escríbenos y te responderemos lo antes posible.
            </p>
            <Link
              to="/support"
              className="mt-3 inline-flex text-sm font-medium text-primary-dark underline underline-offset-4 hover:text-primary dark:text-primary"
            >
              Ir a soporte
            </Link>
          </div>
        </aside>

        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </section>
  )
}

import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Heart,
  LogOut,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sun,
  Truck,
  User as UserIcon,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { useTheme } from '../../context/ThemeContext'
import { cn } from '../../utils/cn'
import { Avatar, Button, Drawer, IconButton, Input } from '../ui'
import { Footer } from './Footer'

export interface StorefrontShellProps {
  children?: ReactNode
  footer?: ReactNode
  onOpenCart?: () => void
}

const navLinks = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/catalog', label: 'Catálogo', end: false },
  { to: '/support', label: 'Soporte', end: false },
]

/**
 * Shell principal de la tienda con barra de anuncio, cabecera sticky,
 * búsqueda siempre visible y accesos rápidos a cuenta, wishlist y carrito.
 */
export function StorefrontShell({
  children,
  footer,
  onOpenCart,
}: StorefrontShellProps) {
  const { user, logout } = useAuth()
  const { count } = useCart()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const activeQuery = searchParams.get('q') ?? ''

  const [searchTerm, setSearchTerm] = useState(activeQuery)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    setSearchTerm(activeQuery)
  }, [activeQuery])

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = searchTerm.trim()
    navigate(trimmed ? `/catalog?q=${encodeURIComponent(trimmed)}` : '/catalog')
    setMobileMenuOpen(false)
  }

  function handleLogout() {
    logout()
    setMobileMenuOpen(false)
    navigate('/')
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      {/* Barra de anuncio */}
      <div className="bg-olive px-4 py-2 text-center text-xs font-medium text-cream sm:text-sm">
        <p className="mx-auto flex max-w-7xl items-center justify-center gap-2">
          <Truck className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Envío gratis en pedidos desde $999 MXN · Cambios y devoluciones sin
            complicaciones
          </span>
        </p>
      </div>

      {/* Header sticky */}
      <header className="sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-3">
            {/* Izquierda: menú móvil + marca */}
            <div className="flex items-center gap-2">
              <IconButton
                label="Abrir menú de navegación"
                className="md:hidden"
                onClick={() => setMobileMenuOpen(true)}
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </IconButton>

              <Link
                to="/"
                className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-ink sm:text-xl"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-control bg-primary text-sm font-bold text-cream shadow-soft">
                  GS
                </span>
                <span>Gorras Store</span>
              </Link>
            </div>

            {/* Navegación desktop */}
            <nav
              aria-label="Navegación principal"
              className="hidden items-center gap-1 md:flex"
            >
              {navLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'rounded-control px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-sand text-ink'
                        : 'text-ink-muted hover:bg-sand/60 hover:text-ink',
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              {user?.role === 'admin' && (
                <NavLink
                  to="/admin"
                  className={({ isActive }) =>
                    cn(
                      'inline-flex items-center gap-1.5 rounded-control px-3 py-2 text-sm font-semibold transition-colors',
                      isActive
                        ? 'bg-primary/15 text-primary-dark dark:text-primary'
                        : 'text-primary-dark hover:bg-primary/10 dark:text-primary',
                    )
                  }
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Admin</span>
                </NavLink>
              )}
            </nav>

            {/* Búsqueda desktop */}
            <form
              onSubmit={handleSearchSubmit}
              role="search"
              aria-label="Buscar productos"
              className="hidden max-w-sm flex-1 md:block"
            >
              <Input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Buscar gorras, marcas..."
                aria-label="Buscar gorras o marcas"
                uiSize="sm"
                leftSlot={<Search className="h-4 w-4" aria-hidden="true" />}
              />
            </form>

            {/* Acciones derechas */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <IconButton
                label={
                  theme === 'dark'
                    ? 'Cambiar a modo claro'
                    : 'Cambiar a modo oscuro'
                }
                onClick={toggleTheme}
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4" aria-hidden="true" />
                )}
              </IconButton>

              <Link
                to="/account/wishlist"
                aria-label="Lista de deseos"
                title="Lista de deseos"
                className="inline-flex h-10 w-10 items-center justify-center rounded-control text-ink transition-colors hover:bg-sand/70"
              >
                <Heart className="h-4 w-4" aria-hidden="true" />
              </Link>

              {user ? (
                <div className="hidden items-center gap-1 sm:flex">
                  <Link
                    to="/account/profile"
                    className="inline-flex items-center gap-2 rounded-control px-2.5 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-sand/70"
                  >
                    <Avatar name={user.fullName || user.email} size="sm" />
                    <span className="max-w-[8rem] truncate">
                      {user.fullName || user.email}
                    </span>
                  </Link>
                  <IconButton
                    label="Cerrar sesión"
                    onClick={handleLogout}
                    className="text-ink-muted hover:text-danger"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                  </IconButton>
                </div>
              ) : (
                <div className="hidden items-center gap-1.5 sm:flex">
                  <Link
                    to="/login"
                    className="rounded-control px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-sand/70"
                  >
                    Ingresar
                  </Link>
                  <Link
                    to="/register"
                    className="rounded-control bg-primary px-3.5 py-2 text-sm font-medium text-cream shadow-soft transition-colors hover:bg-primary-dark"
                  >
                    Crear cuenta
                  </Link>
                </div>
              )}

              {onOpenCart ? (
                <button
                  type="button"
                  onClick={onOpenCart}
                  aria-label={`Abrir carrito (${count} artículos)`}
                  className="relative inline-flex h-10 items-center gap-2 rounded-control border border-line bg-cream px-3 text-sm font-medium text-ink shadow-soft transition-colors hover:bg-sand"
                >
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Carrito</span>
                  {count > 0 && (
                    <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-pill bg-primary px-1.5 text-xs font-bold text-cream tabular-nums">
                      {count}
                    </span>
                  )}
                </button>
              ) : (
                <Link
                  to="/cart"
                  aria-label={`Ir al carrito (${count} artículos)`}
                  className="relative inline-flex h-10 items-center gap-2 rounded-control border border-line bg-cream px-3 text-sm font-medium text-ink shadow-soft transition-colors hover:bg-sand"
                >
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Carrito</span>
                  {count > 0 && (
                    <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-pill bg-primary px-1.5 text-xs font-bold text-cream tabular-nums">
                      {count}
                    </span>
                  )}
                </Link>
              )}
            </div>
          </div>

          {/* Búsqueda siempre visible en móvil */}
          <form
            onSubmit={handleSearchSubmit}
            role="search"
            aria-label="Buscar productos en móvil"
            className="pb-3 md:hidden"
          >
            <Input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Buscar gorras, marcas..."
              aria-label="Buscar gorras o marcas"
              uiSize="sm"
              leftSlot={<Search className="h-4 w-4" aria-hidden="true" />}
            />
          </form>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="flex-1">{children ?? <Outlet />}</main>

      {footer === undefined ? <Footer /> : footer}

      {/* Drawer móvil */}
      <Drawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        side="left"
        size="sm"
        title="Menú"
      >
        <div className="flex flex-col gap-6">
          <nav aria-label="Menú móvil" className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'rounded-control px-3 py-2.5 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-sand text-ink'
                      : 'text-ink-muted hover:bg-sand/60 hover:text-ink',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
            <NavLink
              to="/account/wishlist"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-control px-3 py-2.5 text-sm font-medium text-ink-muted transition-colors hover:bg-sand/60 hover:text-ink"
            >
              Lista de deseos
            </NavLink>
            {user?.role === 'admin' && (
              <NavLink
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-control px-3 py-2.5 text-sm font-semibold text-primary-dark transition-colors hover:bg-primary/10 dark:text-primary"
              >
                Panel de administración
              </NavLink>
            )}
          </nav>

          <div className="border-t border-line pt-4">
            {user ? (
              <div className="flex flex-col gap-3">
                <Link
                  to="/account/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 rounded-control bg-sand/60 p-3 text-sm font-medium text-ink"
                >
                  <Avatar name={user.fullName || user.email} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold">
                      {user.fullName || 'Mi cuenta'}
                    </p>
                    <p className="truncate text-xs text-ink-muted">
                      {user.email}
                    </p>
                  </div>
                </Link>
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={handleLogout}
                  leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
                >
                  Cerrar sesión
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-control border border-line bg-sand text-sm font-medium text-ink"
                >
                  <UserIcon className="h-4 w-4" aria-hidden="true" />
                  <span>Ingresar</span>
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-control bg-primary text-sm font-medium text-cream"
                >
                  Crear cuenta
                </Link>
              </div>
            )}
          </div>
        </div>
      </Drawer>
    </div>
  )
}

import { useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  Boxes,
  FolderKanban,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Moon,
  Package,
  Percent,
  RotateCcw,
  Shield,
  ShoppingCart,
  Store,
  Sun,
  Tags,
  Ticket,
  Users,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { CATALOGS } from '../../pages/admin/catalogConfig'
import { cn } from '../../utils/cn'
import { Avatar, Button, Drawer, IconButton, SkipLink } from '../ui'

export interface AdminShellProps {
  children?: ReactNode
}

const OPERATION_LINKS = [
  { to: '/admin', label: 'Resumen', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Pedidos', icon: ShoppingCart, end: false },
  { to: '/admin/returns', label: 'Devoluciones', icon: RotateCcw, end: false },
  { to: '/admin/support', label: 'Soporte', icon: LifeBuoy, end: false },
]

const CATALOG_LINKS = [
  { to: '/admin/products', label: 'Productos', icon: Package, end: false },
  { to: '/admin/categories', label: 'Tipos de producto', icon: Tags, end: false },
  { to: '/admin/inventory', label: 'Inventario', icon: Boxes, end: false },
]

const GROWTH_LINKS = [
  { to: '/admin/customers', label: 'Clientes', icon: Users, end: false },
  { to: '/admin/users', label: 'Usuarios y roles', icon: Shield, end: false },
  { to: '/admin/coupons', label: 'Cupones', icon: Ticket, end: false },
  { to: '/admin/promotions', label: 'Promociones', icon: Percent, end: false },
  { to: '/admin/reports', label: 'Reportes', icon: BarChart3, end: false },
]

function navItemClass({ isActive }: { isActive: boolean }): string {
  return cn(
    'flex items-center gap-2.5 rounded-control px-3 py-2 text-sm font-medium transition-colors',
    isActive
      ? 'bg-primary text-cream shadow-soft focus-visible:outline-cream'
      : 'text-ink-muted hover:bg-sand/70 hover:text-ink',
  )
}

function AdminSidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Navegación de administración" className="space-y-6">
      <div>
        <p className="px-3 text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Operación
        </p>
        <div className="mt-2 space-y-1">
          {OPERATION_LINKS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                className={navItemClass}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </div>
      </div>

      <div>
        <p className="px-3 text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Catálogo
        </p>
        <div className="mt-2 space-y-1">
          {CATALOG_LINKS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                className={navItemClass}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </div>
      </div>

      <div>
        <p className="px-3 text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Comercial y equipo
        </p>
        <div className="mt-2 space-y-1">
          {GROWTH_LINKS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                className={navItemClass}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </div>
      </div>

      <div>
        <p className="px-3 text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Catálogos auxiliares
        </p>
        <div className="mt-2 space-y-1">
          {CATALOGS.map((catalog) => (
            <NavLink
              key={catalog.key}
              to={`/admin/catalogs/${catalog.key}`}
              onClick={onNavigate}
              className={navItemClass}
            >
              <FolderKanban className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{catalog.label}</span>
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  )
}

/**
 * Shell del panel de administración con barra superior fija y navegación lateral.
 */
export function AdminShell({ children }: AdminShellProps) {
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  function handleLogout() {
    logout()
    setMobileNavOpen(false)
    navigate('/login')
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <SkipLink />
      {/* Cabecera de administración */}
      <header className="sticky top-0 z-30 border-b border-line bg-cream/95 backdrop-blur-md">
        <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <IconButton
              label="Abrir menú de administración"
              className="lg:hidden"
              onClick={() => setMobileNavOpen(true)}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </IconButton>

            <Link
              to="/admin"
              className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-ink"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-control bg-olive text-xs font-bold text-cream shadow-soft">
                GS
              </span>
              <span className="hidden sm:inline">Panel Admin</span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-control border border-line bg-sand/70 px-3 text-xs font-medium text-ink transition-colors hover:bg-sand sm:text-sm"
            >
              <Store className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Ver tienda</span>
            </Link>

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

            {user && (
              <div className="hidden items-center gap-2 pl-1 sm:flex">
                <Avatar name={user.fullName || user.email} size="sm" />
                <span className="max-w-[10rem] truncate text-sm font-medium text-ink">
                  {user.fullName || user.email}
                </span>
              </div>
            )}

            <IconButton
              label="Cerrar sesión"
              onClick={handleLogout}
              className="text-ink-muted hover:text-danger"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </IconButton>
          </div>
        </div>
      </header>

      {/* Cuerpo con sidebar y contenido */}
      <div className="flex flex-1">
        <aside className="hidden w-64 shrink-0 border-r border-line bg-cream/70 p-4 lg:block">
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-1">
            <AdminSidebarNav />
          </div>
        </aside>

        <main
          id="main-content"
          tabIndex={-1}
          className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8"
        >
          {children ?? <Outlet />}
        </main>
      </div>

      {/* Navegación móvil */}
      <Drawer
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        side="left"
        size="sm"
        title="Administración"
        footer={
          <Button
            variant="secondary"
            fullWidth
            onClick={handleLogout}
            leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
          >
            Cerrar sesión
          </Button>
        }
      >
        <AdminSidebarNav onNavigate={() => setMobileNavOpen(false)} />
      </Drawer>
    </div>
  )
}

import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import {
  AdminShell,
  CheckoutShell,
  StorefrontShell,
} from './components/layout'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Catalog from './pages/Catalog'
import ProductDetail from './pages/ProductDetail'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import Orders from './pages/Orders'
import Profile from './pages/Profile'
import NotFound from './pages/NotFound'
import PlaceholderPage from './pages/PlaceholderPage'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminProducts from './pages/admin/AdminProducts'
import AdminOrders from './pages/admin/AdminOrders'
import AdminReturns from './pages/admin/AdminReturns'
import AdminUsers from './pages/admin/AdminUsers'
import AdminCatalogs from './pages/admin/AdminCatalogs'

export default function App() {
  return (
    <Routes>
      {/* Tienda */}
      <Route element={<StorefrontShell />}>
        <Route index element={<Home />} />
        <Route path="catalog" element={<Catalog />} />
        <Route path="catalog/:tipo" element={<Catalog />} />
        <Route path="product/:id" element={<ProductDetail />} />

        <Route
          path="cart"
          element={
            <ProtectedRoute>
              <Cart />
            </ProtectedRoute>
          }
        />

        <Route
          path="support"
          element={
            <PlaceholderPage
              title="Soporte"
              description="El formulario de contacto y las preguntas frecuentes estarán disponibles muy pronto."
            />
          }
        />

        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route
          path="forgot-password"
          element={
            <PlaceholderPage
              title="Recuperar contraseña"
              description="Muy pronto podrás solicitar un enlace para restablecer tu contraseña."
              backTo="/login"
              backLabel="Volver a iniciar sesión"
            />
          }
        />
        <Route
          path="reset-password"
          element={
            <PlaceholderPage
              title="Restablecer contraseña"
              description="Muy pronto podrás definir una nueva contraseña para tu cuenta."
              backTo="/login"
              backLabel="Volver a iniciar sesión"
            />
          }
        />

        {/* Redirecciones de rutas antiguas */}
        <Route
          path="profile"
          element={<Navigate to="/account/profile" replace />}
        />
        <Route
          path="orders"
          element={<Navigate to="/account/orders" replace />}
        />

        {/* Cuenta */}
        <Route path="account">
          <Route index element={<Navigate to="/account/profile" replace />} />
          <Route
            path="profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="addresses"
            element={
              <ProtectedRoute>
                <PlaceholderPage
                  title="Mis direcciones"
                  description="Aquí podrás guardar y administrar tus direcciones de envío."
                  backTo="/account/profile"
                  backLabel="Volver a mi perfil"
                />
              </ProtectedRoute>
            }
          />
          <Route path="orders">
            <Route
              index
              element={
                <ProtectedRoute>
                  <Orders />
                </ProtectedRoute>
              }
            />
            <Route
              path=":id"
              element={
                <ProtectedRoute>
                  <PlaceholderPage
                    title="Detalle del pedido"
                    description="El rastreo y el detalle completo de cada pedido estarán disponibles muy pronto."
                    backTo="/account/orders"
                    backLabel="Volver a mis pedidos"
                  />
                </ProtectedRoute>
              }
            />
          </Route>
          <Route
            path="returns"
            element={
              <ProtectedRoute>
                <PlaceholderPage
                  title="Devoluciones"
                  description="Muy pronto podrás solicitar devoluciones y consultar su estado."
                  backTo="/account/orders"
                  backLabel="Volver a mis pedidos"
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="wishlist"
            element={
              <ProtectedRoute>
                <PlaceholderPage
                  title="Lista de deseos"
                  description="Muy pronto podrás guardar tus gorras favoritas y encontrarlas aquí."
                  backTo="/catalog"
                  backLabel="Explorar catálogo"
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="support"
            element={
              <ProtectedRoute>
                <PlaceholderPage
                  title="Mis solicitudes de soporte"
                  description="Muy pronto podrás consultar tus solicitudes y las respuestas del equipo."
                  backTo="/support"
                  backLabel="Ir a soporte"
                />
              </ProtectedRoute>
            }
          />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Checkout */}
      <Route
        path="checkout"
        element={
          <ProtectedRoute>
            <CheckoutShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<Checkout />} />
        <Route
          path="success/:id"
          element={
            <PlaceholderPage
              title="Pedido confirmado"
              description="La confirmación con el número de pedido y los siguientes pasos estará disponible muy pronto."
              backTo="/catalog"
              backLabel="Seguir comprando"
            />
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Administración */}
      <Route
        path="admin"
        element={
          <ProtectedRoute role="admin">
            <AdminShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />

        <Route path="products" element={<AdminProducts />} />
        <Route
          path="products/new"
          element={
            <PlaceholderPage
              title="Nuevo producto"
              description="El formulario completo para dar de alta productos estará disponible muy pronto."
              backTo="/admin/products"
              backLabel="Volver a productos"
            />
          }
        />
        <Route
          path="products/:id/edit"
          element={
            <PlaceholderPage
              title="Editar producto"
              description="La edición completa de productos estará disponible muy pronto."
              backTo="/admin/products"
              backLabel="Volver a productos"
            />
          }
        />

        <Route
          path="categories"
          element={<Navigate to="/admin/catalogs/tipos-producto" replace />}
        />
        <Route
          path="inventory"
          element={
            <PlaceholderPage
              title="Inventario"
              description="La tabla de stock y mínimos estará disponible muy pronto."
              backTo="/admin/products"
              backLabel="Volver a productos"
            />
          }
        />

        <Route path="orders" element={<AdminOrders />} />
        <Route
          path="orders/:id"
          element={
            <PlaceholderPage
              title="Detalle del pedido"
              description="El detalle administrativo del pedido estará disponible muy pronto."
              backTo="/admin/orders"
              backLabel="Volver a pedidos"
            />
          }
        />

        <Route path="returns" element={<AdminReturns estado="Devuelta" />} />
        <Route
          path="cancellations"
          element={<AdminReturns estado="Cancelada" />}
        />

        <Route
          path="customers"
          element={
            <PlaceholderPage
              title="Clientes"
              description="El listado de clientes y sus compras estará disponible muy pronto."
              backTo="/admin"
              backLabel="Volver al resumen"
            />
          }
        />
        <Route path="users" element={<AdminUsers />} />
        <Route
          path="coupons"
          element={
            <PlaceholderPage
              title="Cupones"
              description="La gestión de cupones estará disponible muy pronto."
              backTo="/admin"
              backLabel="Volver al resumen"
            />
          }
        />
        <Route
          path="promotions"
          element={
            <PlaceholderPage
              title="Promociones"
              description="La gestión de promociones estará disponible muy pronto."
              backTo="/admin"
              backLabel="Volver al resumen"
            />
          }
        />
        <Route
          path="reports"
          element={
            <PlaceholderPage
              title="Reportes"
              description="Los indicadores de ventas y productos destacados estarán disponibles muy pronto."
              backTo="/admin"
              backLabel="Volver al resumen"
            />
          }
        />
        <Route
          path="support"
          element={
            <PlaceholderPage
              title="Bandeja de soporte"
              description="La atención de solicitudes de soporte estará disponible muy pronto."
              backTo="/admin"
              backLabel="Volver al resumen"
            />
          }
        />

        <Route
          path="catalogs"
          element={<Navigate to="/admin/catalogs/tipos-producto" replace />}
        />
        <Route path="catalogs/:catalog" element={<AdminCatalogs />} />

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

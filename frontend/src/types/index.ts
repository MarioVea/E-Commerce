export type Role = 'customer' | 'admin'

export interface UserProfile {
  id_usuario: number
  nombre: string
  primer_apellido: string
  segundo_apellido: string | null
  fecha_nacimiento: string | null
  edad: number | null
  tipo_usuario_rel?: { id_tipo_usuario: number; nombre_tipo_usuario: string }
  estado_usuario?: { id_estado_usuario: number; nombre_estado_usuario: string }
}

export interface User {
  id: string
  email: string
  role: Role
  fullName?: string
  profile?: UserProfile | null
}

export interface Session {
  access_token: string
  refresh_token: string
  expires_in: number
  token_type: string
  user: unknown
}

export interface AuthResponse {
  user: User
  session: Session
}

export interface ProductVariant {
  id_producto_color: number
  id_color: number
  id_talla: number
  color: string | null
  talla: string | null
  precio_compra: number
  precio_venta: number
  stock: number
  disponible: boolean
}

export interface Product {
  id_producto: number
  nombre_producto: string
  descripcion_producto: string | null
  imagen_url: string | null
  galeria: string[]
  activo: boolean
  tipo: string | null
  id_tipo: number
  marca: string | null
  id_marca: number | null
  precio: number
  precio_min: number
  precio_max: number
  stock: number
  disponible: boolean
  calificacion_promedio: number
  total_resenas: number
  variantes: ProductVariant[]
}

export interface CartItem {
  id_producto_color: number
  id_producto: number
  nombre_producto: string
  color: string | null
  talla: string | null
  precio: number
  imagen_url: string | null
  cantidad: number
  stock: number
}

export interface OrderDetail {
  id_venta_detalle: number
  id_venta: number
  id_producto: number
  id_producto_color: number | null
  cantidad: number
  precio: number
  subtotal: number
  producto?: { id_producto: number; nombre_producto: string; imagen_url: string | null }
}

export interface OrderStatusHistory {
  id_historial: number
  id_venta: number
  id_estado_venta: number
  fecha_cambio: string
  nota: string | null
  estado_venta?: { id_estado: number; nombre_estado: string }
}

export interface Order {
  id_venta: number
  numero_pedido?: string
  id_estado_venta: number
  id_usuario: number
  total_venta: number
  subtotal?: number
  impuestos?: number
  descuento?: number
  costo_envio?: number
  id_direccion_envio?: number | null
  envio_destinatario?: string | null
  envio_telefono?: string | null
  envio_direccion?: string | null
  envio_ciudad?: string | null
  envio_provincia?: string | null
  envio_codigo_postal?: string | null
  envio_pais?: string | null
  id_metodo_envio?: number | null
  id_metodo_pago?: number | null
  id_cupon?: number | null
  id_promocion?: number | null
  transportista?: string | null
  numero_guia?: string | null
  fecha_envio: string | null
  fecha_entrega: string | null
  fecha_cancelacion: string | null
  fecha_devolucion: string | null
  fecha_creacion: string
  estado_venta?: { id_estado: number; nombre_estado: string }
  metodo_envio?: { id_metodo_envio: number; nombre: string } | null
  metodo_pago?: { id_metodo_pago: number; nombre: string } | null
  cupon?: { id_cupon: number; codigo: string } | null
  promocion?: { id_promocion: number; nombre: string } | null
  estado_historial?: OrderStatusHistory[]
  usuario?: {
    id_usuario: number
    nombre: string
    primer_apellido: string
    segundo_apellido: string | null
  }
  venta_detalle?: OrderDetail[]
}

export interface OrderTracking {
  id_venta: number
  numero_pedido: string
  estado_actual: string | null
  fecha_creacion: string
  fecha_envio: string | null
  fecha_entrega: string | null
  fecha_cancelacion: string | null
  fecha_devolucion: string | null
  transportista: string | null
  numero_guia: string | null
  historial: Array<{
    id_historial: number
    estado: string | null
    nota: string | null
    fecha_cambio: string
  }>
}

export type ReturnStatus =
  | 'pendiente'
  | 'aprobada'
  | 'rechazada'
  | 'recibida'
  | 'reembolsada'

export interface ReturnItem {
  id_devolucion_detalle: number
  id_solicitud: number
  id_venta_detalle: number
  cantidad: number
  monto: number
  venta_detalle?: {
    id_venta_detalle: number
    id_producto: number
    cantidad: number
    precio: number
    subtotal: number
    producto?: {
      id_producto: number
      nombre_producto: string
      imagen_url: string | null
    }
  }
}

export interface ReturnRequest {
  id_solicitud: number
  id_venta: number
  id_usuario: number
  motivo: string
  descripcion: string | null
  estado: ReturnStatus
  monto_solicitado: number
  monto_reembolsado: number
  metodo_reembolso: string | null
  referencia_reembolso: string | null
  fecha_solicitud: string
  fecha_resolucion: string | null
  fecha_reembolso: string | null
  notas: string | null
  fecha_actualizacion: string
  detalle?: ReturnItem[]
  venta?: {
    id_venta: number
    total_venta: number
    fecha_creacion: string
    estado_venta?: { id_estado: number; nombre_estado: string }
  }
}

export interface CatalogItem {
  [key: string]: string | number | boolean | null
}

export interface AdminCustomer {
  id_usuario: number
  tipo_usuario: number
  nombre: string
  primer_apellido: string
  segundo_apellido: string | null
  fecha_nacimiento: string | null
  edad: number | null
  fecha_creacion: string
  id_estado: number
  auth_id: string | null
  email: string | null
  tipo_usuario_rel?: { id_tipo_usuario: number; nombre_tipo_usuario: string }
  estado_usuario?: { id_estado_usuario: number; nombre_estado_usuario: string }
  total_compras: number
  total_gastado: number
  ticket_promedio: number
  ultima_compra: string | null
  compras_canceladas: number
  compras_devueltas: number
}

export interface CuponAdmin {
  id_cupon: number
  codigo: string
  descripcion: string | null
  tipo_descuento: 'porcentaje' | 'monto_fijo'
  valor: number
  monto_minimo: number
  fecha_inicio: string
  fecha_fin: string | null
  usos_maximos: number | null
  usos_actuales: number
  activo: boolean
  id_producto: number | null
  id_tipo: number | null
  fecha_creacion: string
  producto?: { id_producto: number; nombre_producto: string } | null
  tipo_producto?: { id_tipo: number; nombre_tipo: string } | null
}

export interface PromocionAdmin {
  id_promocion: number
  nombre: string
  descripcion: string | null
  tipo_descuento: 'porcentaje' | 'monto_fijo'
  valor: number
  monto_minimo: number
  fecha_inicio: string
  fecha_fin: string | null
  activo: boolean
  fecha_creacion: string
  productos?: Array<{ id_producto: number; nombre_producto: string }>
}

export interface SalesSummary {
  filtros: { desde?: string; hasta?: string; estado?: string }
  totales: {
    ventas: number
    ventas_validas: number
    ventas_canceladas: number
    ventas_devueltas: number
    ingresos_brutos: number
    ingresos_netos: number
    ticket_promedio: number
  }
  por_estado: Array<{ estado: string; ventas: number; ingresos: number }>
}

export interface SalesReport {
  filtros: { desde?: string; hasta?: string; estado?: string }
  totales: {
    ventas: number
    ventas_validas: number
    ingresos_brutos: number
    ingresos_netos: number
  }
  por_dia: Array<{
    fecha: string
    ventas: number
    ingresos: number
    ingresos_netos: number
  }>
  por_estado: Array<{ estado: string; ventas: number; ingresos: number }>
}

export interface TopProduct {
  id_producto: number
  nombre_producto: string
  imagen_url: string | null
  unidades: number
  ingresos: number
  pedidos: number
}

export interface SolicitudSoporte {
  id_solicitud: number
  id_usuario: number | null
  id_venta: number | null
  nombre_contacto: string
  correo_contacto: string
  asunto: string
  mensaje: string
  estado: 'nuevo' | 'en_revision' | 'respondido' | 'cerrado'
  respuesta: string | null
  fecha_creacion: string
  fecha_actualizacion: string
  fecha_respuesta: string | null
  atendido_por: number | null
}

export interface InventoryItem {
  id_inventario: number
  id_producto_color: number
  id_proveedor: number
  stock: number
  minimo: number
  bajo_minimo: boolean
  agotado: boolean
  disponible: boolean
  producto: {
    id_producto: number
    nombre_producto: string
    imagen_url: string | null
  } | null
  color: string | null
  talla: string | null
}

export interface TipoProducto {
  id_tipo: number
  nombre_tipo: string
}

export interface Category {
  id_tipo: number
  nombre_tipo: string
  total_productos: number
}

export interface Brand {
  id_marca: number
  nombre_marca: string
  total_productos: number
}

export interface Color {
  id_color: number
  nombre_color: string
}

export interface Talla {
  id_talla: number
  clave_talla: string
  nombre_talla: string
}

export interface Proveedor {
  id_proveedor: number
  nombre_proveedor: string
  numero_telefono: string | null
  direccion: string | null
  correo_electronico: string | null
  activo: boolean
}

export interface TipoUsuario {
  id_tipo_usuario: number
  nombre_tipo_usuario: string
}

export interface EstadoUsuario {
  id_estado_usuario: number
  nombre_estado_usuario: string
}

export interface EstadoVenta {
  id_estado: number
  nombre_estado: string
}

export interface Review {
  id_resena: number
  id_producto: number
  autor: string
  calificacion: number
  comentario: string | null
  fecha_creacion: string
}

export interface ReviewSummary {
  calificacion_promedio: number
  total_resenas: number
}

export interface ProductReviews {
  id_producto: number
  resumen: ReviewSummary
  resenas: Review[]
}

export interface Address {
  id_direccion: number
  id_usuario: number
  alias: string
  destinatario: string
  telefono: string
  calle: string
  numero: string | null
  colonia: string | null
  ciudad: string
  provincia: string | null
  codigo_postal: string
  pais: string
  referencia: string | null
  predeterminada: boolean
  activo: boolean
  fecha_creacion: string
  fecha_actualizacion: string
}

export type SupportStatus = 'nuevo' | 'en_revision' | 'respondido' | 'cerrado'

export interface SupportRequest {
  id_solicitud: number
  id_usuario: number | null
  id_venta: number | null
  nombre_contacto: string
  correo_contacto: string
  asunto: string
  mensaje: string
  estado: SupportStatus
  respuesta: string | null
  fecha_creacion: string
  fecha_actualizacion: string
  fecha_respuesta: string | null
  atendido_por: number | null
}

export interface ShippingMethod {
  id_metodo_envio: number
  nombre: string
  descripcion: string | null
  costo: number
  dias_estimados: number | null
  activo: boolean
}

export interface PaymentMethod {
  id_metodo_pago: number
  nombre: string
  descripcion: string | null
  activo: boolean
}

export interface CouponValidationResult {
  cupon: {
    id_cupon: number
    codigo: string
    descripcion: string | null
    tipo_descuento: 'porcentaje' | 'monto_fijo'
    valor: number
  }
  subtotal: number
  descuento: number
  total: number
  monto_minimo: number
}

export interface OrderConfirmation {
  mensaje: string
  numero_pedido: string
  fecha_confirmacion: string
  resumen: {
    articulos: number
    subtotal: number
    descuento: number
    costo_envio: number
    impuestos: number
    total: number
  }
  pedido: Order
}

export interface OrderQuote {
  items: Array<{
    id_producto: number
    id_producto_color: number
    cantidad: number
    precio: number
    subtotal: number
  }>
  subtotal: number
  descuento: number
  base_impuesto: number
  impuesto: {
    id_impuesto: number
    nombre: string
    tasa: number
    monto: number
  } | null
  costo_envio: number
  total: number
  cupon: {
    codigo: string
    descripcion: string | null
    tipo_descuento: string
    valor: number
  } | null
  promocion: {
    id_promocion: number
    nombre: string
    descuento: number
  } | null
  metodo_envio: {
    id_metodo_envio: number
    nombre: string
    dias_estimados: number | null
  } | null
  direccion: {
    id_direccion: number
    destinatario: string
    direccion: string
    ciudad: string
    provincia: string | null
    codigo_postal: string
    pais: string
  } | null
}

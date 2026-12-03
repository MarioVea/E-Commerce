export interface Color {
  id_color: number
  nombre_color: string
}

export interface Talla {
  id_talla: number
  clave_talla: string
  nombre_talla: string
}

export interface TipoProducto {
  id_tipo: number
  nombre_tipo: string
}

export interface Marca {
  id_marca: number
  nombre_marca: string
  activo?: boolean
}

export interface BrandResponse {
  id_marca: number
  nombre_marca: string
  total_productos: number
}

export interface CategoryResponse {
  id_tipo: number
  nombre_tipo: string
  total_productos: number
}

export interface Inventario {
  id_inventario: number
  id_producto_color: number
  id_proveedor: number
  stock: number
  minimo: number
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

export interface InventarioAdminItem {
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

export interface ProductoTalla {
  id_producto_talla: number
  id_producto: number
  id_talla: number
  talla?: Talla
}

export interface ProductoColor {
  id_producto_color: number
  id_producto_talla: number
  id_color: number
  id_producto: number
  disponible: boolean
  precio_compra: string | number
  precio_venta: string | number
  margen_ganancia: string | number
  color?: Color
  producto_talla?: ProductoTalla
  inventario?: Inventario[]
}

export interface Producto {
  id_producto: number
  id_tipo: number
  id_marca: number | null
  nombre_producto: string
  descripcion_producto: string | null
  imagen_url: string | null
  activo: boolean
  tipo_producto?: TipoProducto
  marca?: Marca | null
  producto_color?: ProductoColor[]
}

export interface Usuario {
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
  tipo_usuario_rel?: { id_tipo_usuario: number; nombre_tipo_usuario: string }
  estado_usuario?: { id_estado_usuario: number; nombre_estado_usuario: string }
}

export interface Direccion {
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

export interface MetodoEnvio {
  id_metodo_envio: number
  nombre: string
  descripcion: string | null
  costo: number
  dias_estimados: number | null
  activo: boolean
}

export interface MetodoPago {
  id_metodo_pago: number
  nombre: string
  descripcion: string | null
  activo: boolean
}

export interface VentaEstadoHistorial {
  id_historial: number
  id_venta: number
  id_estado_venta: number
  fecha_cambio: string
  nota: string | null
  estado_venta?: { id_estado: number; nombre_estado: string }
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

export interface DevolucionDetalle {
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

export interface SolicitudDevolucion {
  id_solicitud: number
  id_venta: number
  id_usuario: number
  motivo: string
  descripcion: string | null
  estado: 'pendiente' | 'aprobada' | 'rechazada' | 'recibida' | 'reembolsada'
  monto_solicitado: number
  monto_reembolsado: number
  metodo_reembolso: string | null
  referencia_reembolso: string | null
  fecha_solicitud: string
  fecha_resolucion: string | null
  fecha_reembolso: string | null
  notas: string | null
  fecha_actualizacion: string
  detalle?: DevolucionDetalle[]
  venta?: {
    id_venta: number
    total_venta: number
    fecha_creacion: string
    estado_venta?: { id_estado: number; nombre_estado: string }
  }
}

export interface OrderTrackingResponse {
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

export interface VentaDetalle {
  id_venta_detalle: number
  id_venta: number
  id_producto: number
  id_producto_color: number | null
  cantidad: number
  precio: string | number
  subtotal: string | number
  producto?: { id_producto: number; nombre_producto: string; imagen_url: string | null }
}

export interface Venta {
  id_venta: number
  numero_pedido?: string
  id_estado_venta: number
  id_usuario: number
  total_venta: string | number
  subtotal?: string | number
  impuestos?: string | number
  descuento?: string | number
  costo_envio?: string | number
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
  estado_historial?: VentaEstadoHistorial[]
  usuario?: {
    id_usuario: number
    nombre: string
    primer_apellido: string
    segundo_apellido: string | null
  }
  venta_detalle?: VentaDetalle[]
}

export interface ProductVariantResponse {
  id_producto_color: number
  id_color: number
  id_talla: number
  color: string | null
  talla: string | null
  /** Solo se expone en respuestas administrativas. */
  precio_compra?: number
  precio_venta: number
  /** Solo se expone en respuestas administrativas. */
  margen_ganancia?: number
  stock: number
  disponible: boolean
}

export interface ProductResponse {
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
  variantes: ProductVariantResponse[]
}

export interface ReviewResponse {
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

export interface ProductReviewsResponse {
  id_producto: number
  resumen: ReviewSummary
  resenas: ReviewResponse[]
}

export interface OrderConfirmationResponse {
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
  pedido: Venta
}

export interface WishlistItemResponse extends ProductResponse {
  fecha_agregado: string
}

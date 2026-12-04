export interface CatalogField {
  name: string
  label: string
  type?: 'text' | 'email' | 'tel' | 'checkbox'
}

export interface CatalogConfig {
  key: string
  label: string
  singular: string
  description: string
  pk: string
  fields: CatalogField[]
}

export const CATALOGS: CatalogConfig[] = [
  {
    key: 'tipos-producto',
    label: 'Tipos de producto',
    singular: 'tipo de producto',
    description:
      'Agrupa los productos por categoría para organizar el catálogo de la tienda.',
    pk: 'id_tipo',
    fields: [{ name: 'nombre_tipo', label: 'Nombre' }],
  },
  {
    key: 'colores',
    label: 'Colores',
    singular: 'color',
    description: 'Colores disponibles para las variantes de cada producto.',
    pk: 'id_color',
    fields: [{ name: 'nombre_color', label: 'Nombre' }],
  },
  {
    key: 'tallas',
    label: 'Tallas',
    singular: 'talla',
    description: 'Tallas disponibles para las variantes de cada producto.',
    pk: 'id_talla',
    fields: [
      { name: 'clave_talla', label: 'Clave (XS, S, M...)' },
      { name: 'nombre_talla', label: 'Nombre' },
    ],
  },
  {
    key: 'proveedores',
    label: 'Proveedores',
    singular: 'proveedor',
    description: 'Proveedores asociados al inventario de la tienda.',
    pk: 'id_proveedor',
    fields: [
      { name: 'nombre_proveedor', label: 'Nombre' },
      { name: 'numero_telefono', label: 'Número de teléfono', type: 'tel' },
      { name: 'direccion', label: 'Dirección' },
      { name: 'correo_electronico', label: 'Correo electrónico', type: 'email' },
      { name: 'activo', label: 'Activo', type: 'checkbox' },
    ],
  },
  {
    key: 'tipos-usuario',
    label: 'Tipos de usuario',
    singular: 'tipo de usuario',
    description: 'Clasifica las cuentas según su rol dentro del sistema.',
    pk: 'id_tipo_usuario',
    fields: [{ name: 'nombre_tipo_usuario', label: 'Nombre' }],
  },
  {
    key: 'estados-usuario',
    label: 'Estados de usuario',
    singular: 'estado de usuario',
    description: 'Estados disponibles para las cuentas registradas.',
    pk: 'id_estado_usuario',
    fields: [{ name: 'nombre_estado_usuario', label: 'Nombre' }],
  },
  {
    key: 'estados-venta',
    label: 'Estados de venta',
    singular: 'estado de venta',
    description: 'Estados por los que transita un pedido en la tienda.',
    pk: 'id_estado',
    fields: [{ name: 'nombre_estado', label: 'Nombre' }],
  },
]

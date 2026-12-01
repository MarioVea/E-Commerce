export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      color: {
        Row: {
          id_color: number
          nombre_color: string
        }
        ComputedFields: never
        Insert: {
          id_color?: number
          nombre_color: string
        }
        Update: {
          id_color?: number
          nombre_color?: string
        }
        Relationships: []
      }
      configuracion_impuesto: {
        Row: {
          activo: boolean
          fecha_creacion: string
          id_impuesto: number
          nombre: string
          pais: string
          region: string | null
          tasa: number
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          fecha_creacion?: string
          id_impuesto?: number
          nombre: string
          pais?: string
          region?: string | null
          tasa?: number
        }
        Update: {
          activo?: boolean
          fecha_creacion?: string
          id_impuesto?: number
          nombre?: string
          pais?: string
          region?: string | null
          tasa?: number
        }
        Relationships: []
      }
      cupon: {
        Row: {
          activo: boolean
          codigo: string
          descripcion: string | null
          fecha_creacion: string
          fecha_fin: string | null
          fecha_inicio: string
          id_cupon: number
          id_producto: number | null
          id_tipo: number | null
          monto_minimo: number
          tipo_descuento: string
          usos_actuales: number
          usos_maximos: number | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          codigo: string
          descripcion?: string | null
          fecha_creacion?: string
          fecha_fin?: string | null
          fecha_inicio?: string
          id_cupon?: number
          id_producto?: number | null
          id_tipo?: number | null
          monto_minimo?: number
          tipo_descuento: string
          usos_actuales?: number
          usos_maximos?: number | null
          valor: number
        }
        Update: {
          activo?: boolean
          codigo?: string
          descripcion?: string | null
          fecha_creacion?: string
          fecha_fin?: string | null
          fecha_inicio?: string
          id_cupon?: number
          id_producto?: number | null
          id_tipo?: number | null
          monto_minimo?: number
          tipo_descuento?: string
          usos_actuales?: number
          usos_maximos?: number | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "cupon_id_producto_fkey"
            columns: ["id_producto"]
            isOneToOne: false
            referencedRelation: "producto"
            referencedColumns: ["id_producto"]
          },
          {
            foreignKeyName: "cupon_id_producto_fkey"
            columns: ["id_producto"]
            isOneToOne: false
            referencedRelation: "vw_producto_popularidad"
            referencedColumns: ["id_producto"]
          },
          {
            foreignKeyName: "cupon_id_producto_fkey"
            columns: ["id_producto"]
            isOneToOne: false
            referencedRelation: "vw_productos_mas_vendidos"
            referencedColumns: ["id_producto"]
          },
          {
            foreignKeyName: "cupon_id_tipo_fkey"
            columns: ["id_tipo"]
            isOneToOne: false
            referencedRelation: "tipo_producto"
            referencedColumns: ["id_tipo"]
          },
        ]
      }
      cupon_uso: {
        Row: {
          fecha_uso: string
          id_cupon: number
          id_cupon_uso: number
          id_usuario: number | null
          id_venta: number
        }
        ComputedFields: never
        Insert: {
          fecha_uso?: string
          id_cupon: number
          id_cupon_uso?: number
          id_usuario?: number | null
          id_venta: number
        }
        Update: {
          fecha_uso?: string
          id_cupon?: number
          id_cupon_uso?: number
          id_usuario?: number | null
          id_venta?: number
        }
        Relationships: [
          {
            foreignKeyName: "cupon_uso_id_cupon_fkey"
            columns: ["id_cupon"]
            isOneToOne: false
            referencedRelation: "cupon"
            referencedColumns: ["id_cupon"]
          },
          {
            foreignKeyName: "cupon_uso_id_usuario_fkey"
            columns: ["id_usuario"]
            isOneToOne: false
            referencedRelation: "usuario"
            referencedColumns: ["id_usuario"]
          },
          {
            foreignKeyName: "cupon_uso_id_venta_fkey"
            columns: ["id_venta"]
            isOneToOne: false
            referencedRelation: "venta"
            referencedColumns: ["id_venta"]
          },
        ]
      }
      devolucion_detalle: {
        Row: {
          cantidad: number
          id_devolucion_detalle: number
          id_solicitud: number
          id_venta_detalle: number
          monto: number
        }
        ComputedFields: never
        Insert: {
          cantidad: number
          id_devolucion_detalle?: number
          id_solicitud: number
          id_venta_detalle: number
          monto?: number
        }
        Update: {
          cantidad?: number
          id_devolucion_detalle?: number
          id_solicitud?: number
          id_venta_detalle?: number
          monto?: number
        }
        Relationships: [
          {
            foreignKeyName: "devolucion_detalle_id_solicitud_fkey"
            columns: ["id_solicitud"]
            isOneToOne: false
            referencedRelation: "solicitud_devolucion"
            referencedColumns: ["id_solicitud"]
          },
          {
            foreignKeyName: "devolucion_detalle_id_venta_detalle_fkey"
            columns: ["id_venta_detalle"]
            isOneToOne: false
            referencedRelation: "venta_detalle"
            referencedColumns: ["id_venta_detalle"]
          },
        ]
      }
      direccion: {
        Row: {
          activo: boolean
          alias: string
          calle: string
          ciudad: string
          codigo_postal: string
          colonia: string | null
          destinatario: string
          fecha_actualizacion: string
          fecha_creacion: string
          id_direccion: number
          id_usuario: number
          numero: string | null
          pais: string
          predeterminada: boolean
          provincia: string | null
          referencia: string | null
          telefono: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          alias?: string
          calle: string
          ciudad: string
          codigo_postal: string
          colonia?: string | null
          destinatario: string
          fecha_actualizacion?: string
          fecha_creacion?: string
          id_direccion?: number
          id_usuario: number
          numero?: string | null
          pais?: string
          predeterminada?: boolean
          provincia?: string | null
          referencia?: string | null
          telefono: string
        }
        Update: {
          activo?: boolean
          alias?: string
          calle?: string
          ciudad?: string
          codigo_postal?: string
          colonia?: string | null
          destinatario?: string
          fecha_actualizacion?: string
          fecha_creacion?: string
          id_direccion?: number
          id_usuario?: number
          numero?: string | null
          pais?: string
          predeterminada?: boolean
          provincia?: string | null
          referencia?: string | null
          telefono?: string
        }
        Relationships: [
          {
            foreignKeyName: "direccion_id_usuario_fkey"
            columns: ["id_usuario"]
            isOneToOne: false
            referencedRelation: "usuario"
            referencedColumns: ["id_usuario"]
          },
        ]
      }
      estado_usuario: {
        Row: {
          id_estado_usuario: number
          nombre_estado_usuario: string
        }
        ComputedFields: never
        Insert: {
          id_estado_usuario?: number
          nombre_estado_usuario: string
        }
        Update: {
          id_estado_usuario?: number
          nombre_estado_usuario?: string
        }
        Relationships: []
      }
      estado_venta: {
        Row: {
          id_estado: number
          nombre_estado: string
        }
        ComputedFields: never
        Insert: {
          id_estado?: number
          nombre_estado: string
        }
        Update: {
          id_estado?: number
          nombre_estado?: string
        }
        Relationships: []
      }
      historial_precios: {
        Row: {
          fecha_registro: string
          id_producto_color: number
          margen_ganancia: number
          precio_compra: number
          precio_venta: number
        }
        ComputedFields: never
        Insert: {
          fecha_registro?: string
          id_producto_color: number
          margen_ganancia?: number
          precio_compra: number
          precio_venta: number
        }
        Update: {
          fecha_registro?: string
          id_producto_color?: number
          margen_ganancia?: number
          precio_compra?: number
          precio_venta?: number
        }
        Relationships: [
          {
            foreignKeyName: "historial_precios_id_producto_color_fkey"
            columns: ["id_producto_color"]
            isOneToOne: false
            referencedRelation: "producto_color"
            referencedColumns: ["id_producto_color"]
          },
        ]
      }
      inventario: {
        Row: {
          id_inventario: number
          id_producto_color: number
          id_proveedor: number
          minimo: number
          stock: number
        }
        ComputedFields: never
        Insert: {
          id_inventario?: number
          id_producto_color: number
          id_proveedor: number
          minimo?: number
          stock?: number
        }
        Update: {
          id_inventario?: number
          id_producto_color?: number
          id_proveedor?: number
          minimo?: number
          stock?: number
        }
        Relationships: [
          {
            foreignKeyName: "inventario_id_producto_color_fkey"
            columns: ["id_producto_color"]
            isOneToOne: false
            referencedRelation: "producto_color"
            referencedColumns: ["id_producto_color"]
          },
          {
            foreignKeyName: "inventario_id_proveedor_fkey"
            columns: ["id_proveedor"]
            isOneToOne: false
            referencedRelation: "proveedor"
            referencedColumns: ["id_proveedor"]
          },
        ]
      }
      lista_deseos: {
        Row: {
          fecha_agregado: string
          id_producto: number
          id_usuario: number
        }
        ComputedFields: never
        Insert: {
          fecha_agregado?: string
          id_producto: number
          id_usuario: number
        }
        Update: {
          fecha_agregado?: string
          id_producto?: number
          id_usuario?: number
        }
        Relationships: [
          {
            foreignKeyName: "lista_deseos_id_producto_fkey"
            columns: ["id_producto"]
            isOneToOne: false
            referencedRelation: "producto"
            referencedColumns: ["id_producto"]
          },
          {
            foreignKeyName: "lista_deseos_id_producto_fkey"
            columns: ["id_producto"]
            isOneToOne: false
            referencedRelation: "vw_producto_popularidad"
            referencedColumns: ["id_producto"]
          },
          {
            foreignKeyName: "lista_deseos_id_producto_fkey"
            columns: ["id_producto"]
            isOneToOne: false
            referencedRelation: "vw_productos_mas_vendidos"
            referencedColumns: ["id_producto"]
          },
          {
            foreignKeyName: "lista_deseos_id_usuario_fkey"
            columns: ["id_usuario"]
            isOneToOne: false
            referencedRelation: "usuario"
            referencedColumns: ["id_usuario"]
          },
        ]
      }
      marca: {
        Row: {
          activo: boolean
          fecha_creacion: string
          id_marca: number
          nombre_marca: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          fecha_creacion?: string
          id_marca?: number
          nombre_marca: string
        }
        Update: {
          activo?: boolean
          fecha_creacion?: string
          id_marca?: number
          nombre_marca?: string
        }
        Relationships: []
      }
      metodo_envio: {
        Row: {
          activo: boolean
          costo: number
          descripcion: string | null
          dias_estimados: number | null
          fecha_creacion: string
          id_metodo_envio: number
          nombre: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          costo?: number
          descripcion?: string | null
          dias_estimados?: number | null
          fecha_creacion?: string
          id_metodo_envio?: number
          nombre: string
        }
        Update: {
          activo?: boolean
          costo?: number
          descripcion?: string | null
          dias_estimados?: number | null
          fecha_creacion?: string
          id_metodo_envio?: number
          nombre?: string
        }
        Relationships: []
      }
      metodo_pago: {
        Row: {
          activo: boolean
          descripcion: string | null
          fecha_creacion: string
          id_metodo_pago: number
          nombre: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          descripcion?: string | null
          fecha_creacion?: string
          id_metodo_pago?: number
          nombre: string
        }
        Update: {
          activo?: boolean
          descripcion?: string | null
          fecha_creacion?: string
          id_metodo_pago?: number
          nombre?: string
        }
        Relationships: []
      }
      producto: {
        Row: {
          activo: boolean
          descripcion_producto: string | null
          id_marca: number | null
          id_producto: number
          id_tipo: number
          imagen_url: string | null
          nombre_producto: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          descripcion_producto?: string | null
          id_marca?: number | null
          id_producto?: number
          id_tipo: number
          imagen_url?: string | null
          nombre_producto: string
        }
        Update: {
          activo?: boolean
          descripcion_producto?: string | null
          id_marca?: number | null
          id_producto?: number
          id_tipo?: number
          imagen_url?: string | null
          nombre_producto?: string
        }
        Relationships: [
          {
            foreignKeyName: "producto_id_marca_fkey"
            columns: ["id_marca"]
            isOneToOne: false
            referencedRelation: "marca"
            referencedColumns: ["id_marca"]
          },
          {
            foreignKeyName: "producto_id_tipo_fkey"
            columns: ["id_tipo"]
            isOneToOne: false
            referencedRelation: "tipo_producto"
            referencedColumns: ["id_tipo"]
          },
        ]
      }
      producto_color: {
        Row: {
          disponible: boolean
          id_color: number
          id_producto: number
          id_producto_color: number
          id_producto_talla: number
          margen_ganancia: number
          precio_compra: number
          precio_venta: number
        }
        ComputedFields: never
        Insert: {
          disponible?: boolean
          id_color: number
          id_producto: number
          id_producto_color?: number
          id_producto_talla: number
          margen_ganancia?: number
          precio_compra?: number
          precio_venta?: number
        }
        Update: {
          disponible?: boolean
          id_color?: number
          id_producto?: number
          id_producto_color?: number
          id_producto_talla?: number
          margen_ganancia?: number
          precio_compra?: number
          precio_venta?: number
        }
        Relationships: [
          {
            foreignKeyName: "producto_color_id_color_fkey"
            columns: ["id_color"]
            isOneToOne: false
            referencedRelation: "color"
            referencedColumns: ["id_color"]
          },
          {
            foreignKeyName: "producto_color_id_producto_fkey"
            columns: ["id_producto"]
            isOneToOne: false
            referencedRelation: "producto"
            referencedColumns: ["id_producto"]
          },
          {
            foreignKeyName: "producto_color_id_producto_fkey"
            columns: ["id_producto"]
            isOneToOne: false
            referencedRelation: "vw_producto_popularidad"
            referencedColumns: ["id_producto"]
          },
          {
            foreignKeyName: "producto_color_id_producto_fkey"
            columns: ["id_producto"]
            isOneToOne: false
            referencedRelation: "vw_productos_mas_vendidos"
            referencedColumns: ["id_producto"]
          },
          {
            foreignKeyName: "producto_color_id_producto_talla_fkey"
            columns: ["id_producto_talla"]
            isOneToOne: false
            referencedRelation: "producto_talla"
            referencedColumns: ["id_producto_talla"]
          },
        ]
      }
      producto_talla: {
        Row: {
          id_producto: number
          id_producto_talla: number
          id_talla: number
        }
        ComputedFields: never
        Insert: {
          id_producto: number
          id_producto_talla?: number
          id_talla: number
        }
        Update: {
          id_producto?: number
          id_producto_talla?: number
          id_talla?: number
        }
        Relationships: [
          {
            foreignKeyName: "producto_talla_id_producto_fkey"
            columns: ["id_producto"]
            isOneToOne: false
            referencedRelation: "producto"
            referencedColumns: ["id_producto"]
          },
          {
            foreignKeyName: "producto_talla_id_producto_fkey"
            columns: ["id_producto"]
            isOneToOne: false
            referencedRelation: "vw_producto_popularidad"
            referencedColumns: ["id_producto"]
          },
          {
            foreignKeyName: "producto_talla_id_producto_fkey"
            columns: ["id_producto"]
            isOneToOne: false
            referencedRelation: "vw_productos_mas_vendidos"
            referencedColumns: ["id_producto"]
          },
          {
            foreignKeyName: "producto_talla_id_talla_fkey"
            columns: ["id_talla"]
            isOneToOne: false
            referencedRelation: "talla"
            referencedColumns: ["id_talla"]
          },
        ]
      }
      promocion: {
        Row: {
          activo: boolean
          descripcion: string | null
          fecha_creacion: string
          fecha_fin: string | null
          fecha_inicio: string
          id_promocion: number
          monto_minimo: number
          nombre: string
          tipo_descuento: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          descripcion?: string | null
          fecha_creacion?: string
          fecha_fin?: string | null
          fecha_inicio?: string
          id_promocion?: number
          monto_minimo?: number
          nombre: string
          tipo_descuento: string
          valor: number
        }
        Update: {
          activo?: boolean
          descripcion?: string | null
          fecha_creacion?: string
          fecha_fin?: string | null
          fecha_inicio?: string
          id_promocion?: number
          monto_minimo?: number
          nombre?: string
          tipo_descuento?: string
          valor?: number
        }
        Relationships: []
      }
      promocion_producto: {
        Row: {
          id_producto: number
          id_promocion: number
        }
        ComputedFields: never
        Insert: {
          id_producto: number
          id_promocion: number
        }
        Update: {
          id_producto?: number
          id_promocion?: number
        }
        Relationships: [
          {
            foreignKeyName: "promocion_producto_id_producto_fkey"
            columns: ["id_producto"]
            isOneToOne: false
            referencedRelation: "producto"
            referencedColumns: ["id_producto"]
          },
          {
            foreignKeyName: "promocion_producto_id_producto_fkey"
            columns: ["id_producto"]
            isOneToOne: false
            referencedRelation: "vw_producto_popularidad"
            referencedColumns: ["id_producto"]
          },
          {
            foreignKeyName: "promocion_producto_id_producto_fkey"
            columns: ["id_producto"]
            isOneToOne: false
            referencedRelation: "vw_productos_mas_vendidos"
            referencedColumns: ["id_producto"]
          },
          {
            foreignKeyName: "promocion_producto_id_promocion_fkey"
            columns: ["id_promocion"]
            isOneToOne: false
            referencedRelation: "promocion"
            referencedColumns: ["id_promocion"]
          },
        ]
      }
      proveedor: {
        Row: {
          activo: boolean
          correo_electronico: string | null
          direccion: string | null
          id_proveedor: number
          nombre_proveedor: string
          numero_telefono: string | null
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          correo_electronico?: string | null
          direccion?: string | null
          id_proveedor?: number
          nombre_proveedor: string
          numero_telefono?: string | null
        }
        Update: {
          activo?: boolean
          correo_electronico?: string | null
          direccion?: string | null
          id_proveedor?: number
          nombre_proveedor?: string
          numero_telefono?: string | null
        }
        Relationships: []
      }
      resena: {
        Row: {
          aprobada: boolean
          calificacion: number
          comentario: string | null
          fecha_actualizacion: string
          fecha_creacion: string
          id_producto: number
          id_resena: number
          id_usuario: number
          id_venta: number | null
        }
        ComputedFields: never
        Insert: {
          aprobada?: boolean
          calificacion: number
          comentario?: string | null
          fecha_actualizacion?: string
          fecha_creacion?: string
          id_producto: number
          id_resena?: number
          id_usuario: number
          id_venta?: number | null
        }
        Update: {
          aprobada?: boolean
          calificacion?: number
          comentario?: string | null
          fecha_actualizacion?: string
          fecha_creacion?: string
          id_producto?: number
          id_resena?: number
          id_usuario?: number
          id_venta?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "resena_id_producto_fkey"
            columns: ["id_producto"]
            isOneToOne: false
            referencedRelation: "producto"
            referencedColumns: ["id_producto"]
          },
          {
            foreignKeyName: "resena_id_producto_fkey"
            columns: ["id_producto"]
            isOneToOne: false
            referencedRelation: "vw_producto_popularidad"
            referencedColumns: ["id_producto"]
          },
          {
            foreignKeyName: "resena_id_producto_fkey"
            columns: ["id_producto"]
            isOneToOne: false
            referencedRelation: "vw_productos_mas_vendidos"
            referencedColumns: ["id_producto"]
          },
          {
            foreignKeyName: "resena_id_usuario_fkey"
            columns: ["id_usuario"]
            isOneToOne: false
            referencedRelation: "usuario"
            referencedColumns: ["id_usuario"]
          },
          {
            foreignKeyName: "resena_id_venta_fkey"
            columns: ["id_venta"]
            isOneToOne: false
            referencedRelation: "venta"
            referencedColumns: ["id_venta"]
          },
        ]
      }
      solicitud_devolucion: {
        Row: {
          descripcion: string | null
          estado: string
          fecha_actualizacion: string
          fecha_reembolso: string | null
          fecha_resolucion: string | null
          fecha_solicitud: string
          id_solicitud: number
          id_usuario: number
          id_venta: number
          metodo_reembolso: string | null
          monto_reembolsado: number
          monto_solicitado: number
          motivo: string
          notas: string | null
          referencia_reembolso: string | null
          resuelto_por: number | null
        }
        ComputedFields: never
        Insert: {
          descripcion?: string | null
          estado?: string
          fecha_actualizacion?: string
          fecha_reembolso?: string | null
          fecha_resolucion?: string | null
          fecha_solicitud?: string
          id_solicitud?: number
          id_usuario: number
          id_venta: number
          metodo_reembolso?: string | null
          monto_reembolsado?: number
          monto_solicitado?: number
          motivo: string
          notas?: string | null
          referencia_reembolso?: string | null
          resuelto_por?: number | null
        }
        Update: {
          descripcion?: string | null
          estado?: string
          fecha_actualizacion?: string
          fecha_reembolso?: string | null
          fecha_resolucion?: string | null
          fecha_solicitud?: string
          id_solicitud?: number
          id_usuario?: number
          id_venta?: number
          metodo_reembolso?: string | null
          monto_reembolsado?: number
          monto_solicitado?: number
          motivo?: string
          notas?: string | null
          referencia_reembolso?: string | null
          resuelto_por?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "solicitud_devolucion_id_usuario_fkey"
            columns: ["id_usuario"]
            isOneToOne: false
            referencedRelation: "usuario"
            referencedColumns: ["id_usuario"]
          },
          {
            foreignKeyName: "solicitud_devolucion_id_venta_fkey"
            columns: ["id_venta"]
            isOneToOne: false
            referencedRelation: "venta"
            referencedColumns: ["id_venta"]
          },
          {
            foreignKeyName: "solicitud_devolucion_resuelto_por_fkey"
            columns: ["resuelto_por"]
            isOneToOne: false
            referencedRelation: "usuario"
            referencedColumns: ["id_usuario"]
          },
        ]
      }
      solicitud_soporte: {
        Row: {
          asunto: string
          atendido_por: number | null
          correo_contacto: string
          estado: string
          fecha_actualizacion: string
          fecha_creacion: string
          fecha_respuesta: string | null
          id_solicitud: number
          id_usuario: number | null
          id_venta: number | null
          mensaje: string
          nombre_contacto: string
          respuesta: string | null
        }
        ComputedFields: never
        Insert: {
          asunto: string
          atendido_por?: number | null
          correo_contacto: string
          estado?: string
          fecha_actualizacion?: string
          fecha_creacion?: string
          fecha_respuesta?: string | null
          id_solicitud?: number
          id_usuario?: number | null
          id_venta?: number | null
          mensaje: string
          nombre_contacto: string
          respuesta?: string | null
        }
        Update: {
          asunto?: string
          atendido_por?: number | null
          correo_contacto?: string
          estado?: string
          fecha_actualizacion?: string
          fecha_creacion?: string
          fecha_respuesta?: string | null
          id_solicitud?: number
          id_usuario?: number | null
          id_venta?: number | null
          mensaje?: string
          nombre_contacto?: string
          respuesta?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "solicitud_soporte_atendido_por_fkey"
            columns: ["atendido_por"]
            isOneToOne: false
            referencedRelation: "usuario"
            referencedColumns: ["id_usuario"]
          },
          {
            foreignKeyName: "solicitud_soporte_id_usuario_fkey"
            columns: ["id_usuario"]
            isOneToOne: false
            referencedRelation: "usuario"
            referencedColumns: ["id_usuario"]
          },
          {
            foreignKeyName: "solicitud_soporte_id_venta_fkey"
            columns: ["id_venta"]
            isOneToOne: false
            referencedRelation: "venta"
            referencedColumns: ["id_venta"]
          },
        ]
      }
      talla: {
        Row: {
          clave_talla: string
          id_talla: number
          nombre_talla: string
        }
        ComputedFields: never
        Insert: {
          clave_talla: string
          id_talla?: number
          nombre_talla: string
        }
        Update: {
          clave_talla?: string
          id_talla?: number
          nombre_talla?: string
        }
        Relationships: []
      }
      tipo_producto: {
        Row: {
          id_tipo: number
          nombre_tipo: string
        }
        ComputedFields: never
        Insert: {
          id_tipo?: number
          nombre_tipo: string
        }
        Update: {
          id_tipo?: number
          nombre_tipo?: string
        }
        Relationships: []
      }
      tipo_usuario: {
        Row: {
          id_tipo_usuario: number
          nombre_tipo_usuario: string
        }
        ComputedFields: never
        Insert: {
          id_tipo_usuario?: number
          nombre_tipo_usuario: string
        }
        Update: {
          id_tipo_usuario?: number
          nombre_tipo_usuario?: string
        }
        Relationships: []
      }
      usuario: {
        Row: {
          auth_id: string | null
          edad: number | null
          fecha_creacion: string
          fecha_nacimiento: string | null
          id_estado: number
          id_usuario: number
          nombre: string
          primer_apellido: string
          segundo_apellido: string | null
          tipo_usuario: number
        }
        ComputedFields: never
        Insert: {
          auth_id?: string | null
          edad?: number | null
          fecha_creacion?: string
          fecha_nacimiento?: string | null
          id_estado: number
          id_usuario?: number
          nombre: string
          primer_apellido: string
          segundo_apellido?: string | null
          tipo_usuario: number
        }
        Update: {
          auth_id?: string | null
          edad?: number | null
          fecha_creacion?: string
          fecha_nacimiento?: string | null
          id_estado?: number
          id_usuario?: number
          nombre?: string
          primer_apellido?: string
          segundo_apellido?: string | null
          tipo_usuario?: number
        }
        Relationships: [
          {
            foreignKeyName: "usuario_id_estado_fkey"
            columns: ["id_estado"]
            isOneToOne: false
            referencedRelation: "estado_usuario"
            referencedColumns: ["id_estado_usuario"]
          },
          {
            foreignKeyName: "usuario_tipo_usuario_fkey"
            columns: ["tipo_usuario"]
            isOneToOne: false
            referencedRelation: "tipo_usuario"
            referencedColumns: ["id_tipo_usuario"]
          },
        ]
      }
      venta: {
        Row: {
          costo_envio: number
          descuento: number
          envio_ciudad: string | null
          envio_codigo_postal: string | null
          envio_destinatario: string | null
          envio_direccion: string | null
          envio_pais: string | null
          envio_provincia: string | null
          envio_telefono: string | null
          fecha_cancelacion: string | null
          fecha_creacion: string
          fecha_devolucion: string | null
          fecha_entrega: string | null
          fecha_envio: string | null
          id_cupon: number | null
          id_direccion_envio: number | null
          id_estado_venta: number
          id_metodo_envio: number | null
          id_metodo_pago: number | null
          id_promocion: number | null
          id_usuario: number
          id_venta: number
          impuestos: number
          numero_guia: string | null
          subtotal: number
          total_venta: number
          transportista: string | null
        }
        ComputedFields: never
        Insert: {
          costo_envio?: number
          descuento?: number
          envio_ciudad?: string | null
          envio_codigo_postal?: string | null
          envio_destinatario?: string | null
          envio_direccion?: string | null
          envio_pais?: string | null
          envio_provincia?: string | null
          envio_telefono?: string | null
          fecha_cancelacion?: string | null
          fecha_creacion?: string
          fecha_devolucion?: string | null
          fecha_entrega?: string | null
          fecha_envio?: string | null
          id_cupon?: number | null
          id_direccion_envio?: number | null
          id_estado_venta: number
          id_metodo_envio?: number | null
          id_metodo_pago?: number | null
          id_promocion?: number | null
          id_usuario: number
          id_venta?: number
          impuestos?: number
          numero_guia?: string | null
          subtotal?: number
          total_venta?: number
          transportista?: string | null
        }
        Update: {
          costo_envio?: number
          descuento?: number
          envio_ciudad?: string | null
          envio_codigo_postal?: string | null
          envio_destinatario?: string | null
          envio_direccion?: string | null
          envio_pais?: string | null
          envio_provincia?: string | null
          envio_telefono?: string | null
          fecha_cancelacion?: string | null
          fecha_creacion?: string
          fecha_devolucion?: string | null
          fecha_entrega?: string | null
          fecha_envio?: string | null
          id_cupon?: number | null
          id_direccion_envio?: number | null
          id_estado_venta?: number
          id_metodo_envio?: number | null
          id_metodo_pago?: number | null
          id_promocion?: number | null
          id_usuario?: number
          id_venta?: number
          impuestos?: number
          numero_guia?: string | null
          subtotal?: number
          total_venta?: number
          transportista?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "venta_id_cupon_fkey"
            columns: ["id_cupon"]
            isOneToOne: false
            referencedRelation: "cupon"
            referencedColumns: ["id_cupon"]
          },
          {
            foreignKeyName: "venta_id_direccion_envio_fkey"
            columns: ["id_direccion_envio"]
            isOneToOne: false
            referencedRelation: "direccion"
            referencedColumns: ["id_direccion"]
          },
          {
            foreignKeyName: "venta_id_estado_venta_fkey"
            columns: ["id_estado_venta"]
            isOneToOne: false
            referencedRelation: "estado_venta"
            referencedColumns: ["id_estado"]
          },
          {
            foreignKeyName: "venta_id_estado_venta_fkey"
            columns: ["id_estado_venta"]
            isOneToOne: false
            referencedRelation: "vw_ventas_por_estado"
            referencedColumns: ["id_estado"]
          },
          {
            foreignKeyName: "venta_id_metodo_envio_fkey"
            columns: ["id_metodo_envio"]
            isOneToOne: false
            referencedRelation: "metodo_envio"
            referencedColumns: ["id_metodo_envio"]
          },
          {
            foreignKeyName: "venta_id_metodo_pago_fkey"
            columns: ["id_metodo_pago"]
            isOneToOne: false
            referencedRelation: "metodo_pago"
            referencedColumns: ["id_metodo_pago"]
          },
          {
            foreignKeyName: "venta_id_promocion_fkey"
            columns: ["id_promocion"]
            isOneToOne: false
            referencedRelation: "promocion"
            referencedColumns: ["id_promocion"]
          },
          {
            foreignKeyName: "venta_id_usuario_fkey"
            columns: ["id_usuario"]
            isOneToOne: false
            referencedRelation: "usuario"
            referencedColumns: ["id_usuario"]
          },
        ]
      }
      venta_detalle: {
        Row: {
          cantidad: number
          id_producto: number
          id_producto_color: number | null
          id_venta: number
          id_venta_detalle: number
          precio: number
          subtotal: number
        }
        ComputedFields: never
        Insert: {
          cantidad: number
          id_producto: number
          id_producto_color?: number | null
          id_venta: number
          id_venta_detalle?: number
          precio: number
          subtotal?: number
        }
        Update: {
          cantidad?: number
          id_producto?: number
          id_producto_color?: number | null
          id_venta?: number
          id_venta_detalle?: number
          precio?: number
          subtotal?: number
        }
        Relationships: [
          {
            foreignKeyName: "venta_detalle_id_producto_color_fkey"
            columns: ["id_producto_color"]
            isOneToOne: false
            referencedRelation: "producto_color"
            referencedColumns: ["id_producto_color"]
          },
          {
            foreignKeyName: "venta_detalle_id_producto_fkey"
            columns: ["id_producto"]
            isOneToOne: false
            referencedRelation: "producto"
            referencedColumns: ["id_producto"]
          },
          {
            foreignKeyName: "venta_detalle_id_producto_fkey"
            columns: ["id_producto"]
            isOneToOne: false
            referencedRelation: "vw_producto_popularidad"
            referencedColumns: ["id_producto"]
          },
          {
            foreignKeyName: "venta_detalle_id_producto_fkey"
            columns: ["id_producto"]
            isOneToOne: false
            referencedRelation: "vw_productos_mas_vendidos"
            referencedColumns: ["id_producto"]
          },
          {
            foreignKeyName: "venta_detalle_id_venta_fkey"
            columns: ["id_venta"]
            isOneToOne: false
            referencedRelation: "venta"
            referencedColumns: ["id_venta"]
          },
        ]
      }
      venta_estado_historial: {
        Row: {
          fecha_cambio: string
          id_estado_venta: number
          id_historial: number
          id_usuario: number | null
          id_venta: number
          nota: string | null
        }
        ComputedFields: never
        Insert: {
          fecha_cambio?: string
          id_estado_venta: number
          id_historial?: number
          id_usuario?: number | null
          id_venta: number
          nota?: string | null
        }
        Update: {
          fecha_cambio?: string
          id_estado_venta?: number
          id_historial?: number
          id_usuario?: number | null
          id_venta?: number
          nota?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "venta_estado_historial_id_estado_venta_fkey"
            columns: ["id_estado_venta"]
            isOneToOne: false
            referencedRelation: "estado_venta"
            referencedColumns: ["id_estado"]
          },
          {
            foreignKeyName: "venta_estado_historial_id_estado_venta_fkey"
            columns: ["id_estado_venta"]
            isOneToOne: false
            referencedRelation: "vw_ventas_por_estado"
            referencedColumns: ["id_estado"]
          },
          {
            foreignKeyName: "venta_estado_historial_id_usuario_fkey"
            columns: ["id_usuario"]
            isOneToOne: false
            referencedRelation: "usuario"
            referencedColumns: ["id_usuario"]
          },
          {
            foreignKeyName: "venta_estado_historial_id_venta_fkey"
            columns: ["id_venta"]
            isOneToOne: false
            referencedRelation: "venta"
            referencedColumns: ["id_venta"]
          },
        ]
      }
    }
    Views: {
      vw_producto_popularidad: {
        Row: {
          calificacion_promedio: number | null
          id_producto: number | null
          ingresos: number | null
          nombre_producto: string | null
          total_resenas: number | null
          unidades_vendidas: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_productos_mas_vendidos: {
        Row: {
          id_producto: number | null
          ingresos: number | null
          nombre_producto: string | null
          unidades_vendidas: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_resumen_ventas: {
        Row: {
          ingresos_totales: number | null
          ticket_promedio: number | null
          total_pedidos: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_ventas_diarias: {
        Row: {
          fecha: string | null
          ingresos: number | null
          total_pedidos: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_ventas_por_estado: {
        Row: {
          id_estado: number | null
          ingresos: number | null
          nombre_estado: string | null
          total_pedidos: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      current_usuario_id: { Args: Record<PropertyKey, never>; Returns: number }
      fn_ajustar_stock_variante: {
        Args: { p_delta: number; p_id_producto_color: number }
        Returns: undefined
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const

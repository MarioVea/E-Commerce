import type { User } from '@supabase/supabase-js'
import { supabaseAdmin } from '../config/supabase'
import { ApiError, safeApiError } from '../utils/http'
import { endOfDayUtcExclusive, startOfDayUtc } from '../utils/dates'
import type {
  Direccion,
  OrderConfirmationResponse,
  OrderTrackingResponse,
  Venta,
  VentaDetalle,
  VentaEstadoHistorial,
} from '../types/domain'
import { getOrCreateProfile } from './users'
import { lookups } from './lookups'
import { applyCoupon, findCouponByCode } from './coupons'
import { getPaymentMethod } from './payments'
import { getShippingMethod } from './shipping'
import { calculateTax, resolveTaxRate } from './taxes'
import { findBestPromotion } from './promotions'

const ORDER_SELECT = `
  id_venta, id_estado_venta, id_usuario, total_venta,
  subtotal, impuestos, descuento, costo_envio,
  id_direccion_envio, envio_destinatario, envio_telefono, envio_direccion,
  envio_ciudad, envio_provincia, envio_codigo_postal, envio_pais,
  id_metodo_envio, id_metodo_pago, id_cupon, id_promocion,
  transportista, numero_guia,
  fecha_envio, fecha_entrega, fecha_cancelacion, fecha_devolucion, fecha_creacion,
  estado_venta ( id_estado, nombre_estado ),
  metodo_envio ( id_metodo_envio, nombre ),
  metodo_pago ( id_metodo_pago, nombre ),
  cupon ( id_cupon, codigo ),
  promocion ( id_promocion, nombre ),
  estado_historial:venta_estado_historial (
    id_historial, id_venta, id_estado_venta, fecha_cambio, nota,
    estado_venta ( id_estado, nombre_estado )
  ),
  usuario ( id_usuario, nombre, primer_apellido, segundo_apellido ),
  venta_detalle (
    id_venta_detalle, id_venta, id_producto, id_producto_color, cantidad, precio, subtotal,
    producto ( id_producto, nombre_producto, imagen_url )
  )
`

export interface OrderHistoryFilters {
  estado?: string
  q?: string
  idUsuario?: number
  idMetodoPago?: number
  desde?: string
  hasta?: string
}

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

function sortStateHistory(
  history: VentaEstadoHistorial[] | undefined,
): VentaEstadoHistorial[] {
  return [...(history ?? [])].sort(
    (a, b) =>
      new Date(a.fecha_cambio).getTime() - new Date(b.fecha_cambio).getTime() ||
      a.id_historial - b.id_historial,
  )
}

function shapeOrder(order: Venta): Venta {
  return {
    ...order,
    numero_pedido: `ORD-${String(order.id_venta).padStart(6, '0')}`,
    total_venta: Number(order.total_venta),
    subtotal: Number(order.subtotal ?? 0),
    impuestos: Number(order.impuestos ?? 0),
    descuento: Number(order.descuento ?? 0),
    costo_envio: Number(order.costo_envio ?? 0),
    estado_historial: sortStateHistory(order.estado_historial),
    venta_detalle: (order.venta_detalle ?? []).map((detail: VentaDetalle) => ({
      ...detail,
      precio: Number(detail.precio),
      subtotal: Number(detail.subtotal),
    })),
  }
}

export function buildOrderTracking(order: Venta): OrderTrackingResponse {
  return {
    id_venta: order.id_venta,
    numero_pedido: `ORD-${String(order.id_venta).padStart(6, '0')}`,
    estado_actual: order.estado_venta?.nombre_estado ?? null,
    fecha_creacion: order.fecha_creacion,
    fecha_envio: order.fecha_envio ?? null,
    fecha_entrega: order.fecha_entrega ?? null,
    fecha_cancelacion: order.fecha_cancelacion ?? null,
    fecha_devolucion: order.fecha_devolucion ?? null,
    transportista: order.transportista ?? null,
    numero_guia: order.numero_guia ?? null,
    historial: sortStateHistory(order.estado_historial).map((entry) => ({
      id_historial: entry.id_historial,
      estado: entry.estado_venta?.nombre_estado ?? null,
      nota: entry.nota,
      fecha_cambio: entry.fecha_cambio,
    })),
  }
}

export function buildOrderConfirmation(order: Venta): OrderConfirmationResponse {
  const articulos = (order.venta_detalle ?? []).reduce(
    (sum, detail) => sum + Number(detail.cantidad),
    0,
  )

  return {
    mensaje: 'Compra confirmada correctamente',
    numero_pedido: `ORD-${String(order.id_venta).padStart(6, '0')}`,
    fecha_confirmacion: order.fecha_creacion,
    resumen: {
      articulos,
      subtotal: Number(order.subtotal ?? 0),
      descuento: Number(order.descuento ?? 0),
      costo_envio: Number(order.costo_envio ?? 0),
      impuestos: Number(order.impuestos ?? 0),
      total: Number(order.total_venta),
    },
    pedido: order,
  }
}

export async function getOrder(id: number): Promise<Venta> {
  const { data, error } = await supabaseAdmin
    .from('venta')
    .select(ORDER_SELECT)
    .eq('id_venta', id)
    .maybeSingle()

  if (error) {
    throw safeApiError(
      'orders.getOrder',
      error,
      500,
      'No se pudo consultar el pedido',
    )
  }
  if (!data) throw new ApiError(404, 'Pedido no encontrado')

  return shapeOrder(data as unknown as Venta)
}

export async function listOrders(
  user: User,
  isAdmin: boolean,
  filters: OrderHistoryFilters = {},
): Promise<Venta[]> {
  let query = supabaseAdmin
    .from('venta')
    .select(ORDER_SELECT)
    .order('fecha_creacion', { ascending: false })
    .order('id_venta', { ascending: false })

  if (!isAdmin) {
    const profile = await getOrCreateProfile(user)
    query = query.eq('id_usuario', profile.id_usuario)
  }

  if (filters.estado) {
    const estadoId = await lookups.estadoVenta(filters.estado)
    query = query.eq('id_estado_venta', estadoId)
  }

  if (filters.idUsuario) {
    query = query.eq('id_usuario', filters.idUsuario)
  }

  if (filters.idMetodoPago) {
    query = query.eq('id_metodo_pago', filters.idMetodoPago)
  }

  if (filters.desde) {
    query = query.gte('fecha_creacion', startOfDayUtc(filters.desde))
  }

  if (filters.hasta) {
    query = query.lt('fecha_creacion', endOfDayUtcExclusive(filters.hasta))
  }

  const { data, error } = await query
  if (error) {
    throw safeApiError(
      'orders.listOrders',
      error,
      500,
      'No se pudieron consultar los pedidos',
    )
  }

  let orders = ((data ?? []) as unknown as Venta[]).map(shapeOrder)
  const term = filters.q?.trim().toLowerCase()

  if (term) {
    orders = orders.filter((order) => {
      const name = order.usuario
        ? [order.usuario.nombre, order.usuario.primer_apellido, order.usuario.segundo_apellido]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
        : ''

      return (
        (order.numero_pedido ?? '').toLowerCase().includes(term) ||
        String(order.id_venta).includes(term) ||
        name.includes(term) ||
        (order.envio_destinatario ?? '').toLowerCase().includes(term)
      )
    })
  }

  return orders
}

export async function getOrderForUser(
  user: User,
  id: number,
  isAdmin: boolean,
): Promise<Venta> {
  const order = await getOrder(id)

  if (!isAdmin) {
    const profile = await getOrCreateProfile(user)
    if (order.id_usuario !== profile.id_usuario) {
      throw new ApiError(403, 'Este pedido no pertenece a tu cuenta')
    }
  }

  return order
}

export async function getOrderTracking(
  user: User,
  id: number,
  isAdmin: boolean,
): Promise<OrderTrackingResponse> {
  const order = await getOrderForUser(user, id, isAdmin)
  return buildOrderTracking(order)
}

export interface OrderItemInput {
  id_producto_color: number
  cantidad: number
}

export interface PricedCartItem {
  id_producto: number
  id_tipo: number
  id_producto_color: number
  cantidad: number
  precio: number
  subtotal: number
}

const roundMoney = (value: number): number => Math.round(value * 100) / 100

/**
 * Loads the real variant prices and validates stock for every cart line.
 * Duplicate lines for the same variant are merged before validation.
 */
export async function priceCart(
  items: OrderItemInput[],
): Promise<{ items: PricedCartItem[]; subtotal: number }> {
  if (items.length === 0) {
    throw new ApiError(400, 'El carrito está vacío')
  }

  const quantities = new Map<number, number>()

  for (const item of items) {
    quantities.set(
      item.id_producto_color,
      (quantities.get(item.id_producto_color) ?? 0) + item.cantidad,
    )
  }

  const ids = [...quantities.keys()]

  const { data: variants, error: variantError } = await supabaseAdmin
    .from('producto_color')
    .select(
      `
      id_producto_color, id_producto, precio_venta, disponible,
      producto ( id_tipo ),
      inventario ( id_inventario, stock )
    `,
    )
    .in('id_producto_color', ids)

  if (variantError) {
    throw safeApiError(
      'orders.pricing.variant',
      variantError,
      500,
      'No se pudo validar el producto del pedido',
    )
  }

  const variantMap = new Map(
    ((variants ?? []) as unknown as Array<{
      id_producto_color: number
      id_producto: number
      precio_venta: string | number
      disponible: boolean
      producto?: { id_tipo: number } | null
      inventario?: { id_inventario: number; stock: number }[]
    }>).map((variant) => [variant.id_producto_color, variant]),
  )

  let subtotal = 0

  const pricedItems = ids.map((idProductoColor) => {
    const variant = variantMap.get(idProductoColor)
    const cantidad = quantities.get(idProductoColor) ?? 0

    if (!variant || !variant.disponible || !variant.producto) {
      throw new ApiError(
        400,
        `La variante del producto ${idProductoColor} no está disponible`,
      )
    }

    const stock = (variant.inventario ?? []).reduce(
      (sum, row) => sum + Number(row.stock),
      0,
    )

    if (stock < cantidad) {
      throw new ApiError(
        400,
        `No hay stock suficiente para la variante ${idProductoColor}`,
      )
    }

    const precio = Number(variant.precio_venta)
    const lineTotal = roundMoney(precio * cantidad)
    subtotal = roundMoney(subtotal + lineTotal)

    return {
      id_producto: variant.id_producto,
      id_tipo: variant.producto.id_tipo,
      id_producto_color: variant.id_producto_color,
      cantidad,
      precio,
      subtotal: lineTotal,
    }
  })

  return { items: pricedItems, subtotal }
}

export interface CreateOrderOptions {
  codigoCupon?: string
  idDireccionEnvio?: number
  idMetodoEnvio?: number
  idMetodoPago?: number
}

export interface ShippingSnapshot {
  id_direccion_envio: number | null
  envio_destinatario: string | null
  envio_telefono: string | null
  envio_direccion: string | null
  envio_ciudad: string | null
  envio_provincia: string | null
  envio_codigo_postal: string | null
  envio_pais: string | null
}

export function buildShippingSnapshot(
  address: Direccion | null,
): ShippingSnapshot {
  if (!address) {
    return {
      id_direccion_envio: null,
      envio_destinatario: null,
      envio_telefono: null,
      envio_direccion: null,
      envio_ciudad: null,
      envio_provincia: null,
      envio_codigo_postal: null,
      envio_pais: null,
    }
  }

  const street = [address.calle, address.numero].filter(Boolean).join(' ')
  const addressLine = [street, address.colonia].filter(Boolean).join(', ')

  return {
    id_direccion_envio: address.id_direccion,
    envio_destinatario: address.destinatario,
    envio_telefono: address.telefono,
    envio_direccion: addressLine,
    envio_ciudad: address.ciudad,
    envio_provincia: address.provincia,
    envio_codigo_postal: address.codigo_postal,
    envio_pais: address.pais,
  }
}

async function resolveShippingAddress(
  idUsuario: number,
  idDireccion?: number,
): Promise<Direccion | null> {
  if (idDireccion) {
    const { data, error } = await supabaseAdmin
      .from('direccion')
      .select('*')
      .eq('id_direccion', idDireccion)
      .eq('id_usuario', idUsuario)
      .eq('activo', true)
      .maybeSingle()

    if (error) {
      throw new ApiError(500, 'No se pudo consultar la dirección de envío')
    }

    if (!data) {
      throw new ApiError(
        400,
        'La dirección de envío no existe o no pertenece a tu cuenta',
      )
    }

    return data as Direccion
  }

  const { data, error } = await supabaseAdmin
    .from('direccion')
    .select('*')
    .eq('id_usuario', idUsuario)
    .eq('activo', true)
    .eq('predeterminada', true)
    .maybeSingle()

  if (error) {
    throw new ApiError(500, 'No se pudo consultar la dirección de envío')
  }

  return (data as Direccion | null) ?? null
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

export async function quoteOrder(
  user: User,
  items: OrderItemInput[],
  options: CreateOrderOptions = {},
): Promise<OrderQuote> {
  const priced = await priceCart(items)
  const profile = await getOrCreateProfile(user)
  const address = await resolveShippingAddress(
    profile.id_usuario,
    options.idDireccionEnvio,
  )

  const coupon = options.codigoCupon
    ? await findCouponByCode(options.codigoCupon)
    : null
  const application = coupon ? applyCoupon(coupon, priced.items) : null
  const promotion = await findBestPromotion(priced.items)
  const shippingMethod = options.idMetodoEnvio
    ? await getShippingMethod(options.idMetodoEnvio)
    : null
  const shippingCost = shippingMethod?.costo ?? 0

  const descuento = roundMoney(
    Math.min(
      priced.subtotal,
      (promotion?.descuento ?? 0) + (application?.descuento ?? 0),
    ),
  )
  const taxRate = await resolveTaxRate(address?.pais, address?.provincia)
  const subtotalConDescuento = roundMoney(
    Math.max(0, priced.subtotal - descuento),
  )
  const impuestos = calculateTax(subtotalConDescuento, taxRate?.tasa ?? 0)
  const total = roundMoney(subtotalConDescuento + impuestos + shippingCost)
  const snapshot = buildShippingSnapshot(address)

  return {
    items: priced.items.map((item) => ({
      id_producto: item.id_producto,
      id_producto_color: item.id_producto_color,
      cantidad: item.cantidad,
      precio: item.precio,
      subtotal: item.subtotal,
    })),
    subtotal: priced.subtotal,
    descuento,
    base_impuesto: subtotalConDescuento,
    impuesto: taxRate
      ? {
          id_impuesto: taxRate.id_impuesto,
          nombre: taxRate.nombre,
          tasa: taxRate.tasa,
          monto: impuestos,
        }
      : null,
    costo_envio: shippingCost,
    total,
    cupon: application
      ? {
          codigo: application.cupon.codigo,
          descripcion: application.cupon.descripcion,
          tipo_descuento: application.cupon.tipo_descuento,
          valor: application.cupon.valor,
        }
      : null,
    promocion: promotion
      ? {
          id_promocion: promotion.id_promocion,
          nombre: promotion.nombre,
          descuento: promotion.descuento,
        }
      : null,
    metodo_envio: shippingMethod
      ? {
          id_metodo_envio: shippingMethod.id_metodo_envio,
          nombre: shippingMethod.nombre,
          dias_estimados: shippingMethod.dias_estimados,
        }
      : null,
    direccion: address
      ? {
          id_direccion: address.id_direccion,
          destinatario: address.destinatario,
          direccion: snapshot.envio_direccion ?? '',
          ciudad: address.ciudad,
          provincia: address.provincia,
          codigo_postal: address.codigo_postal,
          pais: address.pais,
        }
      : null,
  }
}

export async function createOrder(
  user: User,
  items: OrderItemInput[],
  options: CreateOrderOptions = {},
): Promise<Venta> {
  const priced = await priceCart(items)
  const profile = await getOrCreateProfile(user)
  const estadoPendiente = await lookups.estadoVenta('Pendiente')
  const address = await resolveShippingAddress(
    profile.id_usuario,
    options.idDireccionEnvio,
  )
  const shipping = buildShippingSnapshot(address)

  const coupon = options.codigoCupon
    ? await findCouponByCode(options.codigoCupon)
    : null
  const application = coupon ? applyCoupon(coupon, priced.items) : null
  const promotion = await findBestPromotion(priced.items)
  const shippingMethod = options.idMetodoEnvio
    ? await getShippingMethod(options.idMetodoEnvio)
    : null
  const shippingCost = shippingMethod?.costo ?? 0
  const paymentMethod = options.idMetodoPago
    ? await getPaymentMethod(options.idMetodoPago)
    : null
  const descuento = roundMoney(
    Math.min(
      priced.subtotal,
      (promotion?.descuento ?? 0) + (application?.descuento ?? 0),
    ),
  )
  const taxRate = await resolveTaxRate(address?.pais, address?.provincia)
  const subtotalConDescuento = roundMoney(
    Math.max(0, priced.subtotal - descuento),
  )
  const impuestos = calculateTax(subtotalConDescuento, taxRate?.tasa ?? 0)
  const total = roundMoney(subtotalConDescuento + impuestos + shippingCost)

  const { data: sale, error: saleError } = await supabaseAdmin
    .from('venta')
    .insert({
      id_estado_venta: estadoPendiente,
      id_usuario: profile.id_usuario,
      subtotal: priced.subtotal,
      impuestos,
      descuento,
      costo_envio: shippingCost,
      total_venta: total,
      id_cupon: coupon?.id_cupon ?? null,
      id_promocion: promotion?.id_promocion ?? null,
      id_metodo_envio: shippingMethod?.id_metodo_envio ?? null,
      id_metodo_pago: paymentMethod?.id_metodo_pago ?? null,
      ...shipping,
    })
    .select('id_venta')
    .single()

  if (saleError) {
    throw safeApiError(
      'orders.create.sale',
      saleError,
      400,
      'No se pudo crear el pedido. Inténtalo de nuevo',
    )
  }

  const { error: detailError } = await supabaseAdmin.from('venta_detalle').insert(
    priced.items.map((detail) => ({
      id_venta: sale.id_venta,
      id_producto: detail.id_producto,
      id_producto_color: detail.id_producto_color,
      cantidad: detail.cantidad,
      precio: detail.precio,
      subtotal: detail.subtotal,
    })),
  )

  if (detailError) {
    await supabaseAdmin.from('venta').delete().eq('id_venta', sale.id_venta)

    if (
      detailError.code === 'P0001' ||
      /stock insuficiente/i.test(detailError.message)
    ) {
      throw new ApiError(
        409,
        'No hay stock suficiente para completar tu compra. Actualiza el carrito e inténtalo de nuevo',
      )
    }

    throw safeApiError(
      'orders.create.detail',
      detailError,
      400,
      'No se pudieron guardar los productos del pedido',
    )
  }

  if (coupon && application) {
    const { error: useError } = await supabaseAdmin.from('cupon_uso').insert({
      id_cupon: coupon.id_cupon,
      id_venta: sale.id_venta,
      id_usuario: profile.id_usuario,
    })

    if (useError) {
      await supabaseAdmin.from('venta').delete().eq('id_venta', sale.id_venta)
      throw new ApiError(400, 'No se pudo registrar el uso del cupón')
    }

    const { data: updated, error: couponUpdateError } = await supabaseAdmin
      .from('cupon')
      .update({ usos_actuales: coupon.usos_actuales + 1 })
      .eq('id_cupon', coupon.id_cupon)
      .eq('usos_actuales', coupon.usos_actuales)
      .select('id_cupon')

    if (couponUpdateError || !updated?.length) {
      await supabaseAdmin.from('venta').delete().eq('id_venta', sale.id_venta)
      throw new ApiError(
        409,
        'El cupón cambió mientras completabas la compra. Inténtalo de nuevo',
      )
    }
  }

  // El stock se descuenta automáticamente desde la base de datos mediante
  // los triggers de inventario (RF-38).

  return getOrder(Number(sale.id_venta))
}

/**
 * Removes the coupon usage linked to an order and frees one use.
 * Failures are logged but do not block cancellation/return.
 */
async function releaseCouponUsage(orderId: number): Promise<void> {
  const { data: usages, error } = await supabaseAdmin
    .from('cupon_uso')
    .select('id_cupon_uso, id_cupon')
    .eq('id_venta', orderId)

  if (error) {
    console.error('[orders.releaseCouponUsage]', error)
    return
  }

  for (const usage of usages ?? []) {
    const { error: deleteError } = await supabaseAdmin
      .from('cupon_uso')
      .delete()
      .eq('id_cupon_uso', usage.id_cupon_uso)

    if (deleteError) {
      console.error('[orders.releaseCouponUsage.delete]', deleteError)
      continue
    }

    const { data: coupon, error: couponError } = await supabaseAdmin
      .from('cupon')
      .select('usos_actuales')
      .eq('id_cupon', usage.id_cupon)
      .maybeSingle()

    if (couponError || !coupon) {
      console.error('[orders.releaseCouponUsage.coupon]', couponError)
      continue
    }

    const current = Number(coupon.usos_actuales ?? 0)
    if (current <= 0) continue

    const { error: updateError } = await supabaseAdmin
      .from('cupon')
      .update({ usos_actuales: current - 1 })
      .eq('id_cupon', usage.id_cupon)

    if (updateError) {
      console.error('[orders.releaseCouponUsage.update]', updateError)
    }
  }
}

export function assertOrderCanBeCancelled(
  state: string | null | undefined,
): void {
  if (state === 'Pendiente' || state === 'Pagada') return

  switch (state) {
    case 'Enviada':
    case 'Entregada':
      throw new ApiError(
        400,
        'El pedido ya fue enviado y no puede cancelarse',
      )
    case 'Cancelada':
      throw new ApiError(400, 'El pedido ya está cancelado')
    case 'Devuelta':
      throw new ApiError(400, 'El pedido ya fue devuelto y no puede cancelarse')
    default:
      throw new ApiError(400, 'Este pedido ya no puede cancelarse')
  }
}

export async function cancelOrder(
  user: User,
  id: number,
  isAdmin: boolean,
): Promise<Venta> {
  const order = await getOrderForUser(user, id, isAdmin)
  assertOrderCanBeCancelled(order.estado_venta?.nombre_estado)

  const [estadoPendiente, estadoPagada, estadoCancelada] = await Promise.all([
    lookups.estadoVenta('Pendiente'),
    lookups.estadoVenta('Pagada'),
    lookups.estadoVenta('Cancelada'),
  ])

  const { data, error } = await supabaseAdmin
    .from('venta')
    .update({
      id_estado_venta: estadoCancelada,
      fecha_cancelacion: today(),
    })
    .eq('id_venta', id)
    .in('id_estado_venta', [estadoPendiente, estadoPagada])
    .select('id_venta')

  if (error) {
    throw safeApiError(
      'orders.cancel',
      error,
      400,
      'No se pudo cancelar el pedido. Inténtalo de nuevo',
    )
  }

  if (!data?.length) {
    throw new ApiError(
      409,
      'El estado del pedido cambió mientras intentabas cancelarlo. Recarga e inténtalo de nuevo',
    )
  }

  await releaseCouponUsage(id)

  // El stock se repone automáticamente desde la base de datos (RF-38).

  return getOrder(id)
}

export async function returnOrder(
  user: User,
  id: number,
  isAdmin: boolean,
): Promise<Venta> {
  const order = await getOrderForUser(user, id, isAdmin)
  const state = order.estado_venta?.nombre_estado

  if (state !== 'Entregada') {
    throw new ApiError(400, 'Solo los pedidos entregados pueden devolverse')
  }

  const estadoDevuelta = await lookups.estadoVenta('Devuelta')

  const { error } = await supabaseAdmin
    .from('venta')
    .update({
      id_estado_venta: estadoDevuelta,
      fecha_devolucion: today(),
    })
    .eq('id_venta', id)

  if (error) {
    throw safeApiError(
      'orders.return',
      error,
      400,
      'No se pudo registrar la devolución del pedido. Inténtalo de nuevo',
    )
  }

  await releaseCouponUsage(id)

  // El stock se repone automáticamente desde la base de datos (RF-38).

  return getOrder(id)
}

export const ORDER_TRANSITIONS: Record<string, string[]> = {
  Pendiente: ['Pagada', 'Cancelada'],
  Pagada: ['Enviada', 'Cancelada'],
  Enviada: ['Entregada', 'Devuelta'],
  Entregada: ['Devuelta'],
  Cancelada: [],
  Devuelta: [],
}

export function assertOrderTransition(
  current: string | null | undefined,
  next: string,
): void {
  if (!current) {
    throw new ApiError(400, 'El pedido no tiene un estado válido')
  }

  if (current === next) {
    throw new ApiError(400, `El pedido ya está en estado ${next}`)
  }

  const allowed = ORDER_TRANSITIONS[current] ?? []

  if (!allowed.includes(next)) {
    throw new ApiError(
      400,
      `No se puede cambiar un pedido de ${current} a ${next}`,
    )
  }
}

export interface UpdateOrderStatusOptions {
  transportista?: string
  numeroGuia?: string
}

export async function updateOrderStatus(
  id: number,
  estado: string,
  options: UpdateOrderStatusOptions = {},
): Promise<Venta> {
  const order = await getOrder(id)
  assertOrderTransition(order.estado_venta?.nombre_estado, estado)

  const estadoId = await lookups.estadoVenta(estado)

  const patch: Record<string, unknown> = { id_estado_venta: estadoId }

  if (estado === 'Enviada') {
    patch.fecha_envio = today()
    if (options.transportista !== undefined) {
      patch.transportista = options.transportista
    }
    if (options.numeroGuia !== undefined) {
      patch.numero_guia = options.numeroGuia
    }
  }
  if (estado === 'Entregada') patch.fecha_entrega = today()
  if (estado === 'Cancelada') patch.fecha_cancelacion = today()
  if (estado === 'Devuelta') patch.fecha_devolucion = today()

  const { data, error } = await supabaseAdmin
    .from('venta')
    .update(patch)
    .eq('id_venta', id)
    .eq('id_estado_venta', order.id_estado_venta)
    .select('id_venta')

  if (error) {
    throw safeApiError(
      'orders.updateStatus',
      error,
      400,
      'No se pudo actualizar el estado del pedido. Inténtalo de nuevo',
    )
  }

  if (!data?.length) {
    throw new ApiError(
      409,
      'El estado del pedido cambió mientras intentabas actualizarlo. Recarga e inténtalo de nuevo',
    )
  }

  if (estado === 'Cancelada' || estado === 'Devuelta') {
    await releaseCouponUsage(id)
  }

  // La reposición de stock la realiza el trigger de estado de venta (RF-38).

  return getOrder(id)
}

export async function listOrdersByStates(states: string[]): Promise<Venta[]> {
  const ids = await Promise.all(states.map((state) => lookups.estadoVenta(state)))

  const { data, error } = await supabaseAdmin
    .from('venta')
    .select(ORDER_SELECT)
    .in('id_estado_venta', ids)
    .order('fecha_creacion', { ascending: false })

  if (error) {
    throw safeApiError(
      'orders.listByStates',
      error,
      500,
      'No se pudieron consultar los pedidos',
    )
  }

  return ((data ?? []) as unknown as Venta[]).map(shapeOrder)
}

export async function getStats() {
  const [salesResult, productsResult, usersResult] = await Promise.all([
    supabaseAdmin.from('venta').select('total_venta, id_estado_venta'),
    supabaseAdmin
      .from('producto')
      .select('id_producto', { count: 'exact', head: true })
      .eq('activo', true),
    supabaseAdmin.from('usuario').select('id_usuario', { count: 'exact', head: true }),
  ])

  if (salesResult.error) {
    throw safeApiError(
      'orders.stats.sales',
      salesResult.error,
      500,
      'No se pudieron consultar las métricas de ventas',
    )
  }
  if (productsResult.error) {
    throw safeApiError(
      'orders.stats.products',
      productsResult.error,
      500,
      'No se pudieron consultar las métricas de productos',
    )
  }
  if (usersResult.error) {
    throw safeApiError(
      'orders.stats.users',
      usersResult.error,
      500,
      'No se pudieron consultar las métricas de usuarios',
    )
  }

  const stateIds = {
    Pendiente: await lookups.estadoVenta('Pendiente'),
    Pagada: await lookups.estadoVenta('Pagada'),
    Enviada: await lookups.estadoVenta('Enviada'),
    Entregada: await lookups.estadoVenta('Entregada'),
    Cancelada: await lookups.estadoVenta('Cancelada'),
    Devuelta: await lookups.estadoVenta('Devuelta'),
  }

  const sales = salesResult.data ?? []
  const countByState = (stateId: number) =>
    sales.filter((sale) => sale.id_estado_venta === stateId).length
  const invalidStateIds = new Set([stateIds.Cancelada, stateIds.Devuelta])
  const ingresos = sales
    .filter((sale) => !invalidStateIds.has(sale.id_estado_venta))
    .reduce((sum, sale) => sum + Number(sale.total_venta), 0)

  return {
    productos: productsResult.count ?? 0,
    usuarios: usersResult.count ?? 0,
    ventas: {
      total: sales.length,
      ingresos: Math.round(ingresos * 100) / 100,
      pendientes: countByState(stateIds.Pendiente),
      pagadas: countByState(stateIds.Pagada),
      enviadas: countByState(stateIds.Enviada),
      entregadas: countByState(stateIds.Entregada),
      canceladas: countByState(stateIds.Cancelada),
      devueltas: countByState(stateIds.Devuelta),
    },
  }
}

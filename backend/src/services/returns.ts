import type { User } from '@supabase/supabase-js'
import { supabaseAdmin } from '../config/supabase'
import { ApiError } from '../utils/http'
import { getOrderForUser } from './orders'
import { getOrCreateProfile } from './users'
import type {
  DevolucionDetalle,
  SolicitudDevolucion,
} from '../types/domain'
import type {
  CreateReturnInput,
  ResolveReturnInput,
} from '../validators/returns'

interface OrderDetailRow {
  id_venta_detalle: number
  cantidad: number
  precio: string | number
  subtotal: string | number
}

interface RawReturnDetail {
  id_devolucion_detalle: number
  id_solicitud: number
  id_venta_detalle: number
  cantidad: number
  monto: string | number
  venta_detalle?: {
    id_venta_detalle: number
    id_producto: number
    cantidad: number
    precio: string | number
    subtotal: string | number
    producto?: {
      id_producto: number
      nombre_producto: string
      imagen_url: string | null
    }
  }
}

interface RawReturn {
  id_solicitud: number
  id_venta: number
  id_usuario: number
  motivo: string
  descripcion: string | null
  estado: SolicitudDevolucion['estado']
  monto_solicitado: string | number
  monto_reembolsado: string | number
  metodo_reembolso: string | null
  referencia_reembolso: string | null
  fecha_solicitud: string
  fecha_resolucion: string | null
  fecha_reembolso: string | null
  notas: string | null
  fecha_actualizacion: string
  venta?: {
    id_venta: number
    total_venta: string | number
    fecha_creacion: string
    estado_venta?: { id_estado: number; nombre_estado: string }
  }
  devolucion_detalle?: RawReturnDetail[]
}

const RETURN_SELECT = `
  id_solicitud, id_venta, id_usuario, motivo, descripcion, estado,
  monto_solicitado, monto_reembolsado, metodo_reembolso, referencia_reembolso,
  fecha_solicitud, fecha_resolucion, fecha_reembolso, notas, fecha_actualizacion,
  venta (
    id_venta, total_venta, fecha_creacion,
    estado_venta ( id_estado, nombre_estado )
  ),
  devolucion_detalle (
    id_devolucion_detalle, id_solicitud, id_venta_detalle, cantidad, monto,
    venta_detalle (
      id_venta_detalle, id_producto, cantidad, precio, subtotal,
      producto ( id_producto, nombre_producto, imagen_url )
    )
  )
`

const ACTIVE_RETURN_STATES = ['pendiente', 'aprobada', 'recibida']

const roundMoney = (value: number): number => Math.round(value * 100) / 100

export interface ReturnItemInput {
  id_venta_detalle: number
  cantidad: number
}

export interface ReturnBuildOptions {
  /** Cantidades ya solicitadas por detalle en devoluciones no rechazadas. */
  returnedByDetail?: Map<number, number>
  /**
   * Proporción del subtotal que el cliente pagó realmente por los productos,
   * incluyendo descuentos e impuestos y excluyendo el costo de envío.
   */
  amountFactor?: number
}

export function buildReturnItems(
  details: OrderDetailRow[],
  requested: ReturnItemInput[],
  options: ReturnBuildOptions = {},
): Array<{ id_venta_detalle: number; cantidad: number; monto: number }> {
  const detailsById = new Map(details.map((detail) => [detail.id_venta_detalle, detail]))
  const seen = new Set<number>()
  const amountFactor = options.amountFactor ?? 1

  return requested.map((item) => {
    if (seen.has(item.id_venta_detalle)) {
      throw new ApiError(
        400,
        'No puedes repetir el mismo producto en la solicitud de devolución',
      )
    }

    seen.add(item.id_venta_detalle)

    const detail = detailsById.get(item.id_venta_detalle)

    if (!detail) {
      throw new ApiError(
        400,
        'El producto seleccionado no pertenece al pedido',
      )
    }

    const alreadyReturned =
      options.returnedByDetail?.get(item.id_venta_detalle) ?? 0
    const available = Math.max(0, Number(detail.cantidad) - alreadyReturned)

    if (available <= 0) {
      throw new ApiError(
        400,
        'Ya devolviste todas las unidades disponibles de este producto',
      )
    }

    if (item.cantidad > available) {
      const unitLabel = available === 1 ? 'unidad' : 'unidades'

      throw new ApiError(
        400,
        alreadyReturned > 0
          ? `No puedes devolver más de ${available} ${unitLabel} de este producto; ya devolviste ${alreadyReturned}`
          : `No puedes devolver más de ${available} ${unitLabel} de este producto`,
      )
    }

    const unitPaid =
      (Number(detail.subtotal) / Number(detail.cantidad)) * amountFactor

    return {
      id_venta_detalle: detail.id_venta_detalle,
      cantidad: item.cantidad,
      monto: roundMoney(unitPaid * item.cantidad),
    }
  })
}

function shapeReturnDetail(detail: RawReturnDetail): DevolucionDetalle {
  return {
    id_devolucion_detalle: detail.id_devolucion_detalle,
    id_solicitud: detail.id_solicitud,
    id_venta_detalle: detail.id_venta_detalle,
    cantidad: Number(detail.cantidad),
    monto: Number(detail.monto),
    venta_detalle: detail.venta_detalle
      ? {
          ...detail.venta_detalle,
          precio: Number(detail.venta_detalle.precio),
          subtotal: Number(detail.venta_detalle.subtotal),
        }
      : undefined,
  }
}

function shapeReturn(row: RawReturn): SolicitudDevolucion {
  return {
    id_solicitud: row.id_solicitud,
    id_venta: row.id_venta,
    id_usuario: row.id_usuario,
    motivo: row.motivo,
    descripcion: row.descripcion,
    estado: row.estado,
    monto_solicitado: Number(row.monto_solicitado),
    monto_reembolsado: Number(row.monto_reembolsado),
    metodo_reembolso: row.metodo_reembolso,
    referencia_reembolso: row.referencia_reembolso,
    fecha_solicitud: row.fecha_solicitud,
    fecha_resolucion: row.fecha_resolucion,
    fecha_reembolso: row.fecha_reembolso,
    notas: row.notas,
    fecha_actualizacion: row.fecha_actualizacion,
    detalle: (row.devolucion_detalle ?? []).map(shapeReturnDetail),
    venta: row.venta
      ? {
          ...row.venta,
          total_venta: Number(row.venta.total_venta),
        }
      : undefined,
  }
}

async function getReturnById(idSolicitud: number): Promise<SolicitudDevolucion> {
  const { data, error } = await supabaseAdmin
    .from('solicitud_devolucion')
    .select(RETURN_SELECT)
    .eq('id_solicitud', idSolicitud)
    .maybeSingle()

  if (error) {
    throw new ApiError(500, 'No se pudo consultar la solicitud de devolución')
  }

  if (!data) {
    throw new ApiError(404, 'Solicitud de devolución no encontrada')
  }

  return shapeReturn(data as unknown as RawReturn)
}

async function getReturnedQuantities(
  orderId: number,
): Promise<Map<number, number>> {
  const { data, error } = await supabaseAdmin
    .from('solicitud_devolucion')
    .select('estado, devolucion_detalle ( id_venta_detalle, cantidad )')
    .eq('id_venta', orderId)
    .neq('estado', 'rechazada')

  if (error) {
    throw new ApiError(
      500,
      'No se pudieron consultar las devoluciones anteriores del pedido',
    )
  }

  const returned = new Map<number, number>()

  for (const request of (data ?? []) as Array<{
    estado: string
    devolucion_detalle?: Array<{ id_venta_detalle: number; cantidad: number }>
  }>) {
    for (const detail of request.devolucion_detalle ?? []) {
      const idDetalle = Number(detail.id_venta_detalle)
      returned.set(
        idDetalle,
        (returned.get(idDetalle) ?? 0) + Number(detail.cantidad),
      )
    }
  }

  return returned
}

export async function createReturnRequest(
  user: User,
  orderId: number,
  input: CreateReturnInput,
): Promise<SolicitudDevolucion> {
  const order = await getOrderForUser(user, orderId, false)

  if (order.estado_venta?.nombre_estado !== 'Entregada') {
    throw new ApiError(
      400,
      'Solo los pedidos entregados pueden tener una solicitud de devolución',
    )
  }

  const profile = await getOrCreateProfile(user)

  const { data: active, error: activeError } = await supabaseAdmin
    .from('solicitud_devolucion')
    .select('id_solicitud')
    .eq('id_venta', orderId)
    .eq('id_usuario', profile.id_usuario)
    .in('estado', ACTIVE_RETURN_STATES)
    .maybeSingle()

  if (activeError) {
    throw new ApiError(
      500,
      'No se pudo verificar si ya existe una solicitud de devolución',
    )
  }

  if (active) {
    throw new ApiError(
      409,
      'Ya existe una solicitud de devolución activa para este pedido',
    )
  }

  const { data: detailRows, error: detailError } = await supabaseAdmin
    .from('venta_detalle')
    .select('id_venta_detalle, cantidad, precio, subtotal')
    .eq('id_venta', orderId)

  if (detailError) {
    throw new ApiError(500, 'No se pudo consultar el detalle del pedido')
  }

  const returnedByDetail = await getReturnedQuantities(orderId)
  const orderSubtotal = Number(order.subtotal ?? 0)
  const paidForItems = Math.max(
    0,
    Number(order.total_venta) - Number(order.costo_envio ?? 0),
  )
  const amountFactor =
    orderSubtotal > 0 ? paidForItems / orderSubtotal : 1

  const items = buildReturnItems(
    (detailRows ?? []) as OrderDetailRow[],
    input.items,
    { returnedByDetail, amountFactor },
  )
  const montoSolicitado = roundMoney(
    items.reduce((sum, item) => sum + item.monto, 0),
  )

  const { data: request, error: requestError } = await supabaseAdmin
    .from('solicitud_devolucion')
    .insert({
      id_venta: orderId,
      id_usuario: profile.id_usuario,
      motivo: input.motivo,
      descripcion: input.descripcion?.trim() || null,
      monto_solicitado: montoSolicitado,
    })
    .select('id_solicitud')
    .single()

  if (requestError) {
    throw new ApiError(400, 'No se pudo crear la solicitud de devolución')
  }

  const { error: itemsError } = await supabaseAdmin
    .from('devolucion_detalle')
    .insert(
      items.map((item) => ({
        id_solicitud: request.id_solicitud,
        id_venta_detalle: item.id_venta_detalle,
        cantidad: item.cantidad,
        monto: item.monto,
      })),
    )

  if (itemsError) {
    await supabaseAdmin
      .from('solicitud_devolucion')
      .delete()
      .eq('id_solicitud', request.id_solicitud)
    throw new ApiError(
      400,
      'No se pudo registrar el detalle de la solicitud de devolución',
    )
  }

  return getReturnById(Number(request.id_solicitud))
}

const today = (): string => new Date().toISOString().slice(0, 10)

const RESOLUTION_TRANSITIONS: Record<
  ResolveReturnInput['accion'],
  {
    from: Array<SolicitudDevolucion['estado']>
    to: SolicitudDevolucion['estado']
  }
> = {
  aprobar: { from: ['pendiente'], to: 'aprobada' },
  rechazar: {
    from: ['pendiente', 'aprobada', 'recibida'],
    to: 'rechazada',
  },
  recibir: { from: ['aprobada'], to: 'recibida' },
  reembolsar: { from: ['aprobada', 'recibida'], to: 'reembolsada' },
}

export async function resolveReturn(
  idSolicitud: number,
  input: ResolveReturnInput,
): Promise<SolicitudDevolucion> {
  const request = await getReturnById(idSolicitud)
  const transition = RESOLUTION_TRANSITIONS[input.accion]

  if (!transition.from.includes(request.estado)) {
    throw new ApiError(
      400,
      `No se puede ${input.accion} una devolución en estado ${request.estado}`,
    )
  }

  const patch: Record<string, unknown> = {
    estado: transition.to,
    fecha_resolucion: today(),
  }

  if (input.notas !== undefined) {
    patch.notas = input.notas?.trim() || null
  }

  if (input.accion === 'reembolsar') {
    const metodo = input.metodo_reembolso?.trim()

    if (!metodo) {
      throw new ApiError(400, 'El método de reembolso es obligatorio')
    }

    const monto = Number(input.monto_reembolsado ?? request.monto_solicitado)

    if (!Number.isFinite(monto) || monto <= 0) {
      throw new ApiError(400, 'El monto del reembolso debe ser mayor que cero')
    }

    if (monto > request.monto_solicitado) {
      throw new ApiError(
        400,
        'El monto del reembolso no puede superar el monto solicitado',
      )
    }

    patch.monto_reembolsado = roundMoney(monto)
    patch.metodo_reembolso = metodo
    patch.referencia_reembolso =
      input.referencia_reembolso?.trim() || null
    patch.fecha_reembolso = today()
  }

  const { data, error } = await supabaseAdmin
    .from('solicitud_devolucion')
    .update(patch)
    .eq('id_solicitud', idSolicitud)
    .eq('estado', request.estado)
    .select('id_solicitud')
    .maybeSingle()

  if (error) {
    throw new ApiError(400, 'No se pudo resolver la solicitud de devolución')
  }

  if (!data) {
    throw new ApiError(
      409,
      'El estado de la devolución cambió mientras intentabas resolverla. Recarga e inténtalo de nuevo',
    )
  }

  return getReturnById(idSolicitud)
}

export async function listAllReturns(): Promise<SolicitudDevolucion[]> {
  const { data, error } = await supabaseAdmin
    .from('solicitud_devolucion')
    .select(RETURN_SELECT)
    .order('fecha_solicitud', { ascending: false })

  if (error) {
    throw new ApiError(500, 'No se pudieron consultar las devoluciones')
  }

  return ((data ?? []) as unknown as RawReturn[]).map(shapeReturn)
}

export async function listUserReturns(
  user: User,
): Promise<SolicitudDevolucion[]> {
  const profile = await getOrCreateProfile(user)

  const { data, error } = await supabaseAdmin
    .from('solicitud_devolucion')
    .select(RETURN_SELECT)
    .eq('id_usuario', profile.id_usuario)
    .order('fecha_solicitud', { ascending: false })

  if (error) {
    throw new ApiError(500, 'No se pudieron consultar tus devoluciones')
  }

  return ((data ?? []) as unknown as RawReturn[]).map(shapeReturn)
}

import { supabaseAdmin } from '../config/supabase'
import { ApiError } from '../utils/http'
import { endOfDayUtcExclusive, startOfDayUtc } from '../utils/dates'
import { lookups } from './lookups'
import type { ReportFilters, TopProductsFilters } from '../validators/reports'

const INVALID_STATES = ['Cancelada', 'Devuelta']

const roundMoney = (value: number): number => Math.round(value * 100) / 100

interface ReportSale {
  id_venta: number
  total_venta: string | number
  fecha_creacion: string
  estado_venta?: { nombre_estado: string } | null
}

async function fetchSales(filters: ReportFilters): Promise<ReportSale[]> {
  let query = supabaseAdmin
    .from('venta')
    .select(
      'id_venta, total_venta, fecha_creacion, estado_venta ( nombre_estado )',
    )
    .order('fecha_creacion')

  if (filters.estado) {
    const estadoId = await lookups.estadoVenta(filters.estado)
    query = query.eq('id_estado_venta', estadoId)
  }

  if (filters.desde) {
    query = query.gte('fecha_creacion', startOfDayUtc(filters.desde))
  }

  if (filters.hasta) {
    query = query.lt('fecha_creacion', endOfDayUtcExclusive(filters.hasta))
  }

  const { data, error } = await query

  if (error) throw new ApiError(500, 'No se pudieron consultar las ventas')

  return (data ?? []) as unknown as ReportSale[]
}

function isInvalidSale(sale: ReportSale): boolean {
  return INVALID_STATES.includes(sale.estado_venta?.nombre_estado ?? '')
}

interface StatusSummary {
  estado: string
  ventas: number
  ingresos: number
}

function summarizeByStatus(sales: ReportSale[]): StatusSummary[] {
  const grouped = new Map<string, StatusSummary>()

  for (const sale of sales) {
    const estado = sale.estado_venta?.nombre_estado ?? 'Sin estado'
    const current = grouped.get(estado) ?? { estado, ventas: 0, ingresos: 0 }

    current.ventas += 1
    current.ingresos = roundMoney(current.ingresos + Number(sale.total_venta))
    grouped.set(estado, current)
  }

  return [...grouped.values()].sort((a, b) => b.ventas - a.ventas)
}

export async function getSalesSummary(filters: ReportFilters = {}) {
  const sales = await fetchSales(filters)
  const validSales = sales.filter((sale) => !isInvalidSale(sale))

  const ingresosBrutos = roundMoney(
    sales.reduce((sum, sale) => sum + Number(sale.total_venta), 0),
  )
  const ingresosNetos = roundMoney(
    validSales.reduce((sum, sale) => sum + Number(sale.total_venta), 0),
  )

  return {
    filtros: filters,
    totales: {
      ventas: sales.length,
      ventas_validas: validSales.length,
      ventas_canceladas: sales.filter(
        (sale) => sale.estado_venta?.nombre_estado === 'Cancelada',
      ).length,
      ventas_devueltas: sales.filter(
        (sale) => sale.estado_venta?.nombre_estado === 'Devuelta',
      ).length,
      ingresos_brutos: ingresosBrutos,
      ingresos_netos: ingresosNetos,
      ticket_promedio:
        validSales.length > 0
          ? roundMoney(ingresosNetos / validSales.length)
          : 0,
    },
    por_estado: summarizeByStatus(sales),
  }
}

export async function getSalesReport(filters: ReportFilters = {}) {
  const sales = await fetchSales(filters)
  const byDay = new Map<
    string,
    { fecha: string; ventas: number; ingresos: number; ingresos_netos: number }
  >()

  for (const sale of sales) {
    const fecha = sale.fecha_creacion.slice(0, 10)
    const current =
      byDay.get(fecha) ??
      { fecha, ventas: 0, ingresos: 0, ingresos_netos: 0 }

    const total = Number(sale.total_venta)
    current.ventas += 1
    current.ingresos = roundMoney(current.ingresos + total)
    if (!isInvalidSale(sale)) {
      current.ingresos_netos = roundMoney(current.ingresos_netos + total)
    }
    byDay.set(fecha, current)
  }

  const validSales = sales.filter((sale) => !isInvalidSale(sale))
  const ingresosNetos = roundMoney(
    validSales.reduce((sum, sale) => sum + Number(sale.total_venta), 0),
  )

  return {
    filtros: filters,
    totales: {
      ventas: sales.length,
      ventas_validas: validSales.length,
      ingresos_brutos: roundMoney(
        sales.reduce((sum, sale) => sum + Number(sale.total_venta), 0),
      ),
      ingresos_netos: ingresosNetos,
    },
    por_dia: [...byDay.values()].sort((a, b) => a.fecha.localeCompare(b.fecha)),
    por_estado: summarizeByStatus(sales),
  }
}

interface SaleDetailRow {
  id_producto: number
  cantidad: number
  subtotal: string | number
  producto?: {
    id_producto: number
    nombre_producto: string
    imagen_url: string | null
  } | null
  venta?: {
    id_venta: number
    fecha_creacion: string
    estado_venta?: { nombre_estado: string } | null
  } | null
}

export interface TopProduct {
  id_producto: number
  nombre_producto: string
  imagen_url: string | null
  unidades: number
  ingresos: number
  pedidos: number
}

export async function getTopProducts(
  filters: TopProductsFilters,
): Promise<TopProduct[]> {
  const { data, error } = await supabaseAdmin.from('venta_detalle').select(
    `
    id_producto, cantidad, subtotal,
    producto ( id_producto, nombre_producto, imagen_url ),
    venta!inner (
      id_venta, fecha_creacion,
      estado_venta ( nombre_estado )
    )
  `,
  )

  if (error) {
    throw new ApiError(500, 'No se pudieron consultar los productos vendidos')
  }

  const grouped = new Map<
    number,
    TopProduct & { pedidosSet: Set<number> }
  >()

  for (const row of (data ?? []) as unknown as SaleDetailRow[]) {
    const sale = row.venta

    if (!sale) continue

    const fecha = sale.fecha_creacion.slice(0, 10)
    const estado = sale.estado_venta?.nombre_estado ?? ''

    if (filters.desde && fecha < filters.desde) continue
    if (filters.hasta && fecha > filters.hasta) continue

    if (filters.estado) {
      if (estado !== filters.estado) continue
    } else if (INVALID_STATES.includes(estado)) {
      continue
    }

    const product = row.producto
    const idProducto = Number(row.id_producto)
    const current = grouped.get(idProducto) ?? {
      id_producto: idProducto,
      nombre_producto: product?.nombre_producto ?? `Producto ${idProducto}`,
      imagen_url: product?.imagen_url ?? null,
      unidades: 0,
      ingresos: 0,
      pedidos: 0,
      pedidosSet: new Set<number>(),
    }

    current.unidades += Number(row.cantidad)
    current.ingresos = roundMoney(current.ingresos + Number(row.subtotal))
    current.pedidosSet.add(Number(sale.id_venta))
    current.pedidos = current.pedidosSet.size
    grouped.set(idProducto, current)
  }

  return [...grouped.values()]
    .sort((a, b) => b.unidades - a.unidades || b.ingresos - a.ingresos)
    .slice(0, filters.limit)
    .map(({ pedidosSet: _pedidosSet, ...product }) => product)
}

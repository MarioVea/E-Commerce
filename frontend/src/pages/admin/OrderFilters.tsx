import { CalendarDays, Search, SlidersHorizontal, X } from 'lucide-react'
import type { Order } from '../../types'
import { formatOrderNumber, ORDER_STATUS_META } from '../../utils/orders'
import { Button, Card, CardContent, Input, Select } from '../../components/ui'

export interface OrderFilterState {
  busqueda: string
  estado: string
  desde: string
  hasta: string
}

export const EMPTY_ORDER_FILTERS: OrderFilterState = {
  busqueda: '',
  estado: '',
  desde: '',
  hasta: '',
}

export function hasActiveOrderFilters(filters: OrderFilterState): boolean {
  return Boolean(
    filters.busqueda || filters.estado || filters.desde || filters.hasta,
  )
}

function toDateKey(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function filterOrders(
  orders: Order[],
  filters: OrderFilterState,
  getDate: (order: Order) => string | null = (order) => order.fecha_creacion,
): Order[] {
  const term = filters.busqueda.trim().toLowerCase()

  return orders.filter((order) => {
    if (term) {
      const numero = formatOrderNumber(order).toLowerCase()
      const cliente = order.usuario
        ? `${order.usuario.nombre} ${order.usuario.primer_apellido} ${order.usuario.segundo_apellido ?? ''}`.toLowerCase()
        : ''
      const productos = (order.venta_detalle ?? [])
        .map((detail) => detail.producto?.nombre_producto ?? '')
        .join(' ')
        .toLowerCase()

      const matches =
        numero.includes(term) ||
        String(order.id_venta).includes(term) ||
        cliente.includes(term) ||
        String(order.id_usuario).includes(term) ||
        productos.includes(term)

      if (!matches) return false
    }

    if (
      filters.estado &&
      order.estado_venta?.nombre_estado !== filters.estado
    ) {
      return false
    }

    const dateKey = toDateKey(getDate(order) ?? '')
    if (filters.desde && dateKey < filters.desde) return false
    if (filters.hasta && dateKey > filters.hasta) return false

    return true
  })
}

interface OrderFiltersProps {
  value: OrderFilterState
  onChange: (filters: OrderFilterState) => void
  showStatus?: boolean
}

export default function OrderFilters({
  value,
  onChange,
  showStatus = true,
}: OrderFiltersProps) {
  const update = (patch: Partial<OrderFilterState>) =>
    onChange({ ...value, ...patch })
  const active = hasActiveOrderFilters(value)

  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-2">
          <SlidersHorizontal
            className="h-4 w-4 text-ink-muted"
            aria-hidden="true"
          />
          <p className="text-sm font-semibold text-ink">Filtros</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Input
            type="search"
            value={value.busqueda}
            onChange={(event) => update({ busqueda: event.target.value })}
            placeholder="Pedido, cliente o producto"
            aria-label="Buscar pedidos"
            leftSlot={<Search className="h-4 w-4" aria-hidden="true" />}
          />

          {showStatus && (
            <Select
              value={value.estado}
              onChange={(event) => update({ estado: event.target.value })}
              aria-label="Filtrar por estado"
            >
              <option value="">Todos los estados</option>
              {Object.keys(ORDER_STATUS_META).map((estado) => (
                <option key={estado} value={estado}>
                  {estado}
                </option>
              ))}
            </Select>
          )}

          <Input
            type="date"
            value={value.desde}
            max={value.hasta || undefined}
            onChange={(event) => update({ desde: event.target.value })}
            aria-label="Fecha inicial"
            leftSlot={<CalendarDays className="h-4 w-4" aria-hidden="true" />}
          />

          <Input
            type="date"
            value={value.hasta}
            min={value.desde || undefined}
            onChange={(event) => update({ hasta: event.target.value })}
            aria-label="Fecha final"
            leftSlot={<CalendarDays className="h-4 w-4" aria-hidden="true" />}
          />
        </div>

        {active && (
          <div className="flex justify-end border-t border-line pt-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onChange({ ...EMPTY_ORDER_FILTERS })}
              leftIcon={<X className="h-4 w-4" aria-hidden="true" />}
            >
              Limpiar filtros
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

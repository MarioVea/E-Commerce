import type { Order } from '../../types'

export interface OrderFilterState {
  cliente: string
  producto: string
  desde: string
  hasta: string
}

export const EMPTY_ORDER_FILTERS: OrderFilterState = {
  cliente: '',
  producto: '',
  desde: '',
  hasta: '',
}

export function hasActiveOrderFilters(filters: OrderFilterState): boolean {
  return Boolean(filters.cliente || filters.producto || filters.desde || filters.hasta)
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
  const cliente = filters.cliente.trim().toLowerCase()
  const producto = filters.producto.trim().toLowerCase()

  return orders.filter((order) => {
    if (cliente) {
      const nombre = order.usuario
        ? `${order.usuario.nombre} ${order.usuario.primer_apellido}`.toLowerCase()
        : ''
      const id = String(order.id_usuario)
      if (!nombre.includes(cliente) && !id.includes(cliente)) return false
    }

    if (producto) {
      const matchesProduct = (order.venta_detalle ?? []).some((detail) => {
        const nombre = (detail.producto?.nombre_producto ?? '').toLowerCase()
        return nombre.includes(producto) || String(detail.id_producto).includes(producto)
      })
      if (!matchesProduct) return false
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
}

const inputClass =
  'w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100'

export default function OrderFilters({ value, onChange }: OrderFiltersProps) {
  const update = (patch: Partial<OrderFilterState>) => onChange({ ...value, ...patch })

  return (
    <div className="mt-4 grid gap-3 rounded-lg bg-white p-4 shadow dark:bg-gray-800 sm:grid-cols-2 lg:grid-cols-4">
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium text-gray-700 dark:text-gray-200">Cliente</span>
        <input
          type="search"
          value={value.cliente}
          onChange={(event) => update({ cliente: event.target.value })}
          placeholder="Nombre o ID del cliente"
          className={inputClass}
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium text-gray-700 dark:text-gray-200">Producto</span>
        <input
          type="search"
          value={value.producto}
          onChange={(event) => update({ producto: event.target.value })}
          placeholder="Nombre o ID del producto"
          className={inputClass}
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium text-gray-700 dark:text-gray-200">Desde</span>
        <input
          type="date"
          value={value.desde}
          max={value.hasta || undefined}
          onChange={(event) => update({ desde: event.target.value })}
          className={inputClass}
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium text-gray-700 dark:text-gray-200">Hasta</span>
        <input
          type="date"
          value={value.hasta}
          min={value.desde || undefined}
          onChange={(event) => update({ hasta: event.target.value })}
          className={inputClass}
        />
      </label>

      {hasActiveOrderFilters(value) && (
        <div className="sm:col-span-2 lg:col-span-4">
          <button
            type="button"
            onClick={() => onChange(EMPTY_ORDER_FILTERS)}
            className="rounded border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            Limpiar filtros
          </button>
        </div>
      )}
    </div>
  )
}

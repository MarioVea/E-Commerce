import { useQuery } from '@tanstack/react-query'
import { api } from '../services/api'
import type { Order, OrderTracking } from '../types'

export interface OrderBundle {
  order: Order
  tracking: OrderTracking
}

/**
 * Carga el pedido y su rastreo con una sola consulta compartida.
 */
export function useOrderDetail(orderId: number, enabled = true) {
  return useQuery({
    queryKey: ['order', orderId],
    enabled: enabled && Number.isInteger(orderId) && orderId > 0,
    queryFn: async (): Promise<OrderBundle> => {
      const [orderResponse, trackingResponse] = await Promise.all([
        api.get<Order>(`/orders/${orderId}`),
        api.get<OrderTracking>(`/orders/${orderId}/tracking`),
      ])

      return {
        order: orderResponse.data,
        tracking: trackingResponse.data,
      }
    },
  })
}

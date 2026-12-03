import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import type { Product } from '../types'

export interface WishlistItem extends Product {
  fecha_agregado: string
}

const WISHLIST_KEY = ['wishlist'] as const

function readErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (
      error as {
        response?: { data?: { error?: string; message?: string } }
      }
    ).response
    return response?.data?.error ?? response?.data?.message ?? fallback
  }
  return fallback
}

/**
 * Lista de deseos del usuario autenticado con actualización optimista de la caché.
 */
export function useWishlist() {
  const { user } = useAuth()
  const toast = useToast()
  const queryClient = useQueryClient()

  const wishlistQuery = useQuery({
    queryKey: WISHLIST_KEY,
    queryFn: async () => {
      const res = await api.get<WishlistItem[]>('/account/wishlist')
      return res.data
    },
    enabled: Boolean(user),
    staleTime: 60_000,
  })

  const addMutation = useMutation({
    mutationFn: async (productId: number) => {
      const res = await api.post<{ item: WishlistItem }>('/account/wishlist', {
        id_producto: productId,
      })
      return res.data.item
    },
    onSuccess: (item) => {
      queryClient.setQueryData<WishlistItem[]>(WISHLIST_KEY, (current) => {
        const items = current ?? []
        if (items.some((entry) => entry.id_producto === item.id_producto)) {
          return items
        }
        return [item, ...items]
      })
      toast.success('Agregado a tu lista de deseos', item.nombre_producto)
    },
    onError: (error: unknown) => {
      toast.error(
        'No pudimos agregar el producto',
        readErrorMessage(error, 'Intenta nuevamente en unos momentos.'),
      )
    },
  })

  const removeMutation = useMutation({
    mutationFn: async (productId: number) => {
      await api.delete(`/account/wishlist/${productId}`)
      return productId
    },
    onSuccess: (productId) => {
      queryClient.setQueryData<WishlistItem[]>(WISHLIST_KEY, (current) =>
        (current ?? []).filter((item) => item.id_producto !== productId),
      )
      toast.success('Producto quitado de tu lista de deseos')
    },
    onError: (error: unknown) => {
      toast.error(
        'No pudimos quitar el producto',
        readErrorMessage(error, 'Intenta nuevamente en unos momentos.'),
      )
    },
  })

  function isWishlisted(productId: number): boolean {
    return (wishlistQuery.data ?? []).some(
      (item) => item.id_producto === productId,
    )
  }

  function toggle(product: Product): void {
    if (!user) {
      toast.info(
        'Inicia sesión para guardar favoritos',
        'Crea una cuenta o ingresa para conservar tu lista de deseos.',
      )
      return
    }

    if (isWishlisted(product.id_producto)) {
      removeMutation.mutate(product.id_producto)
    } else {
      addMutation.mutate(product.id_producto)
    }
  }

  return {
    items: wishlistQuery.data ?? [],
    isLoading: wishlistQuery.isLoading,
    isError: wishlistQuery.isError,
    refetch: wishlistQuery.refetch,
    isWishlisted,
    toggle,
    remove: (productId: number) => removeMutation.mutate(productId),
    removingProductId: removeMutation.isPending
      ? removeMutation.variables
      : undefined,
    isUpdating: addMutation.isPending || removeMutation.isPending,
  }
}

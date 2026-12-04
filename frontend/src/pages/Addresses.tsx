import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { MapPin, Pencil, Phone, Plus, Star, Trash2 } from 'lucide-react'
import { api } from '../services/api'
import { useToast } from '../context/ToastContext'
import type { Address } from '../types'
import { cn } from '../utils/cn'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  SkeletonCard,
} from '../components/ui'
import { buttonBaseClasses, buttonVariantClasses } from '../components/ui/buttonStyles'

function readApiError(error: unknown, fallback: string): string {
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

interface AddressCardProps {
  address: Address
  onSetDefault: (address: Address) => void
  onDelete: (address: Address) => void
  isSettingDefault: boolean
  isDeleting: boolean
}

function AddressCard({
  address,
  onSetDefault,
  onDelete,
  isSettingDefault,
  isDeleting,
}: AddressCardProps) {
  const cityLine = [address.colonia, address.ciudad, address.provincia]
    .filter(Boolean)
    .join(', ')

  return (
    <Card
      className={cn(
        'flex h-full flex-col',
        address.predeterminada && 'border-primary/40',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
            {address.alias}
          </p>
          <h3 className="mt-1 truncate font-display text-lg font-semibold text-ink">
            {address.destinatario}
          </h3>
        </div>
        {address.predeterminada && (
          <Badge variant="primary">Predeterminada</Badge>
        )}
      </div>

      <address className="mt-4 not-italic text-sm leading-relaxed text-ink-muted">
        <span className="block font-medium text-ink">
          {address.calle}
          {address.numero ? ` ${address.numero}` : ''}
        </span>
        {cityLine && <span className="block">{cityLine}</span>}
        <span className="block">
          C.P. {address.codigo_postal} · {address.pais}
        </span>
      </address>

      <p className="mt-3 flex items-center gap-2 text-sm text-ink-muted">
        <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
        {address.telefono}
      </p>

      {address.referencia && (
        <p className="mt-2 text-xs leading-relaxed text-ink-muted">
          <span className="font-medium text-ink">Referencia:</span>{' '}
          {address.referencia}
        </p>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
        {address.predeterminada ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-dark dark:text-primary">
            <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            Se usará al pagar
          </span>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onSetDefault(address)}
            loading={isSettingDefault}
            leftIcon={<Star className="h-4 w-4" aria-hidden="true" />}
          >
            Marcar predeterminada
          </Button>
        )}

        <div className="flex items-center gap-1">
          <Link
            to={`/account/addresses/${address.id_direccion}/edit`}
            className="inline-flex h-9 items-center gap-1.5 rounded-control px-3 text-sm font-medium text-primary-dark transition-colors hover:bg-primary/10 dark:text-primary"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Editar
          </Link>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDelete(address)}
            disabled={isDeleting}
            className="text-danger hover:bg-danger/10"
            leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
          >
            Eliminar
          </Button>
        </div>
      </div>
    </Card>
  )
}

export default function Addresses() {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [addressToDelete, setAddressToDelete] = useState<Address | null>(null)

  const addressesQuery = useQuery({
    queryKey: ['addresses'],
    queryFn: async () => {
      const res = await api.get<Address[]>('/account/addresses')
      return res.data
    },
  })

  const addresses = addressesQuery.data ?? []

  const defaultMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.patch(`/account/addresses/${id}/default`)
      return id
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses'] })
      toast.success(
        'Dirección predeterminada actualizada',
        'La usaremos automáticamente en tu próximo pedido.',
      )
    },
    onError: (error: unknown) => {
      toast.error(
        'No pudimos actualizar la dirección',
        readApiError(error, 'Intenta nuevamente en unos momentos.'),
      )
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/account/addresses/${id}`)
      return id
    },
    onSuccess: () => {
      setAddressToDelete(null)
      queryClient.invalidateQueries({ queryKey: ['addresses'] })
      toast.success(
        'Dirección eliminada',
        'La dirección se quitó de tu cuenta.',
      )
    },
    onError: (error: unknown) => {
      setAddressToDelete(null)
      toast.error(
        'No pudimos eliminar la dirección',
        readApiError(error, 'Intenta nuevamente en unos momentos.'),
      )
    },
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">
            Mis direcciones
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">
            Administra los lugares donde quieres recibir tus pedidos.
          </p>
        </div>

        <Link
          to="/account/addresses/new"
          className={cn(
            buttonBaseClasses,
            buttonVariantClasses.primary,
            'h-10 px-4 text-sm',
          )}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Agregar dirección
        </Link>
      </div>

      {addressesQuery.isLoading && (
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 2 }, (_, index) => (
            <SkeletonCard key={index} />
          ))}
        </div>
      )}

      {addressesQuery.isError && (
        <ErrorState
          title="No pudimos cargar tus direcciones"
          description="Revisa tu conexión y vuelve a intentarlo."
          onRetry={() => addressesQuery.refetch()}
        />
      )}

      {!addressesQuery.isLoading &&
        !addressesQuery.isError &&
        addresses.length === 0 && (
          <EmptyState
            icon={<MapPin className="h-6 w-6" aria-hidden="true" />}
            title="Aún no tienes direcciones"
            description="Agrega una dirección para recibir tus pedidos sin contratiempos."
            action={
              <Link
                to="/account/addresses/new"
                className={cn(
                  buttonBaseClasses,
                  buttonVariantClasses.primary,
                  'h-10 px-4 text-sm',
                )}
              >
                Agregar mi primera dirección
              </Link>
            }
          />
        )}

      {addresses.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((address) => (
            <AddressCard
              key={address.id_direccion}
              address={address}
              onSetDefault={(selected) =>
                defaultMutation.mutate(selected.id_direccion)
              }
              onDelete={setAddressToDelete}
              isSettingDefault={
                defaultMutation.isPending &&
                defaultMutation.variables === address.id_direccion
              }
              isDeleting={
                deleteMutation.isPending &&
                deleteMutation.variables === address.id_direccion
              }
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(addressToDelete)}
        onClose={() => {
          if (!deleteMutation.isPending) setAddressToDelete(null)
        }}
        onConfirm={() => {
          if (addressToDelete) {
            deleteMutation.mutate(addressToDelete.id_direccion)
          }
        }}
        title="Eliminar dirección"
        message={
          <>
            ¿Seguro que quieres eliminar la dirección{' '}
            <span className="font-semibold text-ink">
              {addressToDelete?.alias}
            </span>
            ?{' '}
            {addressToDelete?.predeterminada
              ? 'Como es tu dirección predeterminada, elegiremos otra automáticamente si tienes más guardadas.'
              : 'Esta acción no se puede deshacer.'}
          </>
        }
        confirmLabel="Eliminar dirección"
        loading={deleteMutation.isPending}
      />
    </div>
  )
}

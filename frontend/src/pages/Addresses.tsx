import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { MapPin, Pencil, Phone, Plus } from 'lucide-react'
import { api } from '../services/api'
import type { Address } from '../types'
import { cn } from '../utils/cn'
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  SkeletonCard,
} from '../components/ui'
import { buttonBaseClasses, buttonVariantClasses } from '../components/ui/buttonStyles'

function AddressCard({ address }: { address: Address }) {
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

      <div className="mt-auto flex items-center justify-end border-t border-line pt-4">
        <Link
          to={`/account/addresses/${address.id_direccion}/edit`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-dark underline-offset-4 transition-colors hover:text-primary hover:underline dark:text-primary"
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
          Editar
        </Link>
      </div>
    </Card>
  )
}

export default function Addresses() {
  const addressesQuery = useQuery({
    queryKey: ['addresses'],
    queryFn: async () => {
      const res = await api.get<Address[]>('/account/addresses')
      return res.data
    },
  })

  const addresses = addressesQuery.data ?? []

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
            <AddressCard key={address.id_direccion} address={address} />
          ))}
        </div>
      )}
    </div>
  )
}

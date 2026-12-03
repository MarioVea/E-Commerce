import { useEffect, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Building2,
  Check,
  Hash,
  Home,
  MapPin,
  Phone,
  Plus,
  User as UserIcon,
} from 'lucide-react'
import { api } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import type { Address } from '../../types'
import { cn } from '../../utils/cn'
import {
  Badge,
  Button,
  Checkbox,
  ErrorState,
  Field,
  Input,
  Skeleton,
  Textarea,
} from '../ui'

interface NewAddressForm {
  alias: string
  destinatario: string
  telefono: string
  calle: string
  numero: string
  colonia: string
  ciudad: string
  provincia: string
  codigoPostal: string
  pais: string
  referencia: string
  predeterminada: boolean
}

type FormErrors = Partial<Record<keyof NewAddressForm, string>>

const EMPTY_ADDRESS_FORM: NewAddressForm = {
  alias: 'Casa',
  destinatario: '',
  telefono: '',
  calle: '',
  numero: '',
  colonia: '',
  ciudad: '',
  provincia: '',
  codigoPostal: '',
  pais: 'México',
  referencia: '',
  predeterminada: false,
}

const PHONE_PATTERN = /^[0-9+()\s-]+$/

function validateAddressForm(form: NewAddressForm): FormErrors {
  const errors: FormErrors = {}
  const alias = form.alias.trim()
  const destinatario = form.destinatario.trim()
  const telefono = form.telefono.trim()
  const calle = form.calle.trim()
  const ciudad = form.ciudad.trim()
  const pais = form.pais.trim()
  const codigoPostal = form.codigoPostal.trim()

  if (alias.length < 2) {
    errors.alias = 'El alias debe tener al menos 2 caracteres.'
  } else if (alias.length > 50) {
    errors.alias = 'El alias es demasiado largo.'
  }

  if (destinatario.length < 2) {
    errors.destinatario = 'Ingresa el nombre del destinatario.'
  } else if (destinatario.length > 120) {
    errors.destinatario = 'El nombre del destinatario es demasiado largo.'
  }

  if (telefono.length < 10) {
    errors.telefono = 'El teléfono debe tener al menos 10 caracteres.'
  } else if (telefono.length > 20) {
    errors.telefono = 'El teléfono es demasiado largo.'
  } else if (!PHONE_PATTERN.test(telefono)) {
    errors.telefono = 'El teléfono contiene caracteres no válidos.'
  }

  if (calle.length < 3) {
    errors.calle = 'La calle es obligatoria.'
  } else if (calle.length > 150) {
    errors.calle = 'La calle es demasiado larga.'
  }

  if (form.numero.trim().length > 20) {
    errors.numero = 'El número es demasiado largo.'
  }

  if (form.colonia.trim().length > 120) {
    errors.colonia = 'La colonia es demasiado larga.'
  }

  if (ciudad.length < 2) {
    errors.ciudad = 'La ciudad es obligatoria.'
  } else if (ciudad.length > 100) {
    errors.ciudad = 'La ciudad es demasiado larga.'
  }

  if (form.provincia.trim().length > 100) {
    errors.provincia = 'El estado o provincia es demasiado largo.'
  }

  if (!codigoPostal) {
    errors.codigoPostal = 'Ingresa el código postal.'
  } else if (!/^\d{5}$/.test(codigoPostal)) {
    errors.codigoPostal = 'El código postal debe tener 5 dígitos.'
  }

  if (pais.length < 2) {
    errors.pais = 'El país es obligatorio.'
  } else if (pais.length > 60) {
    errors.pais = 'El país es demasiado largo.'
  }

  if (form.referencia.trim().length > 250) {
    errors.referencia = 'La referencia es demasiado larga.'
  }

  return errors
}

function readApiError(error: unknown): string {
  const fallback = 'No pudimos guardar la dirección. Intenta nuevamente.'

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

export function formatAddressSummary(address: Address): string {
  const street = [address.calle, address.numero].filter(Boolean).join(' ')
  const locality = [address.colonia, address.ciudad, address.provincia]
    .filter(Boolean)
    .join(', ')
  return [street, locality, `C.P. ${address.codigo_postal}`, address.pais]
    .filter(Boolean)
    .join(' · ')
}

export interface AddressStepProps {
  selectedAddressId: number | null
  onSelectAddress: (address: Address) => void
  onStepErrorClear?: () => void
}

export function AddressStep({
  selectedAddressId,
  onSelectAddress,
  onStepErrorClear,
}: AddressStepProps) {
  const toast = useToast()
  const queryClient = useQueryClient()

  const addressesQuery = useQuery({
    queryKey: ['addresses'],
    queryFn: async () => {
      const response = await api.get<Address[]>('/account/addresses')
      return response.data
    },
  })

  const addresses = addressesQuery.data ?? []
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [form, setForm] = useState<NewAddressForm>(EMPTY_ADDRESS_FORM)
  const [formErrors, setFormErrors] = useState<FormErrors>({})
  const [formGeneralError, setFormGeneralError] = useState('')

  useEffect(() => {
    if (addresses.length === 0) return

    const alreadySelected = addresses.some(
      (address) => address.id_direccion === selectedAddressId,
    )
    if (alreadySelected) return

    const preferred =
      addresses.find((address) => address.predeterminada) ?? addresses[0]
    if (preferred) {
      onSelectAddress(preferred)
    }
  }, [addresses, selectedAddressId, onSelectAddress])

  useEffect(() => {
    if (!addressesQuery.isLoading && !addressesQuery.isError && addresses.length === 0) {
      setShowCreateForm(true)
      setForm((current) => ({ ...current, predeterminada: true }))
    }
  }, [addressesQuery.isLoading, addressesQuery.isError, addresses.length])

  const createAddress = useMutation({
    mutationFn: async (input: NewAddressForm) => {
      const payload = {
        alias: input.alias.trim(),
        destinatario: input.destinatario.trim(),
        telefono: input.telefono.trim(),
        calle: input.calle.trim(),
        numero: input.numero.trim() || null,
        colonia: input.colonia.trim() || null,
        ciudad: input.ciudad.trim(),
        provincia: input.provincia.trim() || null,
        codigo_postal: input.codigoPostal.trim(),
        pais: input.pais.trim(),
        referencia: input.referencia.trim() || null,
        predeterminada: input.predeterminada,
      }
      const response = await api.post<Address>('/account/addresses', payload)
      return response.data
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['addresses'] })
      onSelectAddress(created)
      onStepErrorClear?.()
      setShowCreateForm(false)
      setForm(EMPTY_ADDRESS_FORM)
      setFormErrors({})
      setFormGeneralError('')
      toast.success(
        'Dirección guardada',
        'La seleccionamos para entregar este pedido.',
      )
    },
    onError: (error: unknown) => {
      setFormGeneralError(readApiError(error))
    },
  })

  function updateField<K extends keyof NewAddressForm>(
    field: K,
    value: NewAddressForm[K],
  ): void {
    setForm((current) => ({ ...current, [field]: value }))
    setFormGeneralError('')
    setFormErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  function handleSaveAddress(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    event.stopPropagation()

    const nextErrors = validateAddressForm(form)
    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors)
      setFormGeneralError('Revisa los campos marcados antes de guardar.')
      return
    }

    setFormErrors({})
    setFormGeneralError('')
    createAddress.mutate(form)
  }

  if (addressesQuery.isLoading) {
    return (
      <div className="space-y-3" aria-hidden="true">
        <Skeleton className="h-28 w-full rounded-card" />
        <Skeleton className="h-28 w-full rounded-card" />
      </div>
    )
  }

  if (addressesQuery.isError) {
    return (
      <ErrorState
        title="No pudimos cargar tus direcciones"
        description="Revisa tu conexión y vuelve a intentarlo."
        onRetry={() => addressesQuery.refetch()}
      />
    )
  }

  return (
    <div className="space-y-4">
      {addresses.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-ink">
              Elige una dirección guardada
            </p>
            {!showCreateForm && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setForm(EMPTY_ADDRESS_FORM)
                  setFormErrors({})
                  setFormGeneralError('')
                  setShowCreateForm(true)
                }}
                leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              >
                Nueva dirección
              </Button>
            )}
          </div>

          <div
            role="radiogroup"
            aria-label="Direcciones de envío guardadas"
            className="grid gap-3 sm:grid-cols-2"
          >
            {addresses.map((address) => {
              const isSelected = address.id_direccion === selectedAddressId

              return (
                <button
                  key={address.id_direccion}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => {
                    onSelectAddress(address)
                    onStepErrorClear?.()
                  }}
                  className={cn(
                    'flex flex-col items-start rounded-card border p-4 text-left transition-all focus-visible:outline-none focus-visible:shadow-focus',
                    isSelected
                      ? 'border-primary bg-primary/5 shadow-soft'
                      : 'border-line bg-canvas hover:border-primary/40 hover:bg-sand/30',
                  )}
                >
                  <div className="flex w-full items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                          isSelected
                            ? 'border-primary bg-primary text-cream'
                            : 'border-line bg-cream',
                        )}
                      >
                        {isSelected && (
                          <Check className="h-3 w-3" aria-hidden="true" />
                        )}
                      </span>
                      <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                        {address.alias}
                      </span>
                    </div>
                    {address.predeterminada && (
                      <Badge variant="primary" size="sm">
                        Predeterminada
                      </Badge>
                    )}
                  </div>

                  <p className="mt-2.5 font-display text-sm font-semibold text-ink">
                    {address.destinatario}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    {formatAddressSummary(address)}
                  </p>
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-ink-muted">
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    {address.telefono}
                  </p>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {showCreateForm && (
        <form
          onSubmit={handleSaveAddress}
          noValidate
          className="space-y-4 rounded-card border border-line bg-sand/30 p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-ink">
                {addresses.length === 0
                  ? 'Agrega tu dirección de envío'
                  : 'Nueva dirección de envío'}
              </h3>
              <p className="mt-0.5 text-xs text-ink-muted">
                Se guardará en tu cuenta para este y futuros pedidos.
              </p>
            </div>
            {addresses.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowCreateForm(false)}
              >
                Cancelar
              </Button>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Alias"
              htmlFor="checkout-addr-alias"
              error={formErrors.alias}
              required
            >
              <Input
                id="checkout-addr-alias"
                type="text"
                placeholder="Casa, Oficina..."
                value={form.alias}
                error={Boolean(formErrors.alias)}
                leftSlot={<Home className="h-4 w-4" aria-hidden="true" />}
                onChange={(e) => updateField('alias', e.target.value)}
              />
            </Field>

            <Field
              label="Destinatario"
              htmlFor="checkout-addr-recipient"
              error={formErrors.destinatario}
              required
            >
              <Input
                id="checkout-addr-recipient"
                type="text"
                autoComplete="name"
                placeholder="Quién recibe el pedido"
                value={form.destinatario}
                error={Boolean(formErrors.destinatario)}
                leftSlot={<UserIcon className="h-4 w-4" aria-hidden="true" />}
                onChange={(e) => updateField('destinatario', e.target.value)}
              />
            </Field>

            <Field
              label="Teléfono"
              htmlFor="checkout-addr-phone"
              error={formErrors.telefono}
              required
            >
              <Input
                id="checkout-addr-phone"
                type="tel"
                autoComplete="tel"
                placeholder="10 dígitos"
                value={form.telefono}
                error={Boolean(formErrors.telefono)}
                leftSlot={<Phone className="h-4 w-4" aria-hidden="true" />}
                onChange={(e) => updateField('telefono', e.target.value)}
              />
            </Field>

            <Field
              label="Código postal"
              htmlFor="checkout-addr-cp"
              error={formErrors.codigoPostal}
              required
            >
              <Input
                id="checkout-addr-cp"
                type="text"
                inputMode="numeric"
                maxLength={5}
                placeholder="00000"
                value={form.codigoPostal}
                error={Boolean(formErrors.codigoPostal)}
                leftSlot={<Hash className="h-4 w-4" aria-hidden="true" />}
                onChange={(e) => updateField('codigoPostal', e.target.value)}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Field
              label="Calle"
              htmlFor="checkout-addr-street"
              error={formErrors.calle}
              required
            >
              <Input
                id="checkout-addr-street"
                type="text"
                autoComplete="street-address"
                placeholder="Nombre de la calle"
                value={form.calle}
                error={Boolean(formErrors.calle)}
                leftSlot={<MapPin className="h-4 w-4" aria-hidden="true" />}
                onChange={(e) => updateField('calle', e.target.value)}
              />
            </Field>

            <Field
              label="Número"
              htmlFor="checkout-addr-number"
              error={formErrors.numero}
            >
              <Input
                id="checkout-addr-number"
                type="text"
                placeholder="Ext. / Int."
                value={form.numero}
                error={Boolean(formErrors.numero)}
                onChange={(e) => updateField('numero', e.target.value)}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Colonia"
              htmlFor="checkout-addr-colony"
              error={formErrors.colonia}
            >
              <Input
                id="checkout-addr-colony"
                type="text"
                placeholder="Colonia o barrio"
                value={form.colonia}
                error={Boolean(formErrors.colonia)}
                onChange={(e) => updateField('colonia', e.target.value)}
              />
            </Field>

            <Field
              label="Ciudad"
              htmlFor="checkout-addr-city"
              error={formErrors.ciudad}
              required
            >
              <Input
                id="checkout-addr-city"
                type="text"
                autoComplete="address-level2"
                placeholder="Ciudad"
                value={form.ciudad}
                error={Boolean(formErrors.ciudad)}
                leftSlot={<Building2 className="h-4 w-4" aria-hidden="true" />}
                onChange={(e) => updateField('ciudad', e.target.value)}
              />
            </Field>

            <Field
              label="Estado / Provincia"
              htmlFor="checkout-addr-state"
              error={formErrors.provincia}
            >
              <Input
                id="checkout-addr-state"
                type="text"
                autoComplete="address-level1"
                placeholder="Estado"
                value={form.provincia}
                error={Boolean(formErrors.provincia)}
                onChange={(e) => updateField('provincia', e.target.value)}
              />
            </Field>

            <Field
              label="País"
              htmlFor="checkout-addr-country"
              error={formErrors.pais}
              required
            >
              <Input
                id="checkout-addr-country"
                type="text"
                autoComplete="country-name"
                value={form.pais}
                error={Boolean(formErrors.pais)}
                onChange={(e) => updateField('pais', e.target.value)}
              />
            </Field>
          </div>

          <Field
            label="Referencias de entrega (opcional)"
            htmlFor="checkout-addr-ref"
            error={formErrors.referencia}
          >
            <Textarea
              id="checkout-addr-ref"
              rows={2}
              placeholder="Color de fachada, entre calles o indicaciones para el repartidor"
              value={form.referencia}
              error={Boolean(formErrors.referencia)}
              onChange={(e) => updateField('referencia', e.target.value)}
            />
          </Field>

          <Checkbox
            id="checkout-addr-default"
            checked={form.predeterminada}
            onChange={(e) => updateField('predeterminada', e.target.checked)}
            label="Marcar como dirección predeterminada"
          />

          {formGeneralError && (
            <p
              role="alert"
              className="rounded-control border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
            >
              {formGeneralError}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-2">
            <Button type="submit" loading={createAddress.isPending}>
              Guardar y usar dirección
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}

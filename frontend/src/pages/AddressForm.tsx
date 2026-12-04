import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Building2,
  Hash,
  Home,
  MapPin,
  Phone,
  Plus,
  Save,
  User,
} from 'lucide-react'
import { api } from '../services/api'
import { useToast } from '../context/ToastContext'
import type { Address } from '../types'
import {
  Button,
  Card,
  CardContent,
  Checkbox,
  ErrorState,
  Field,
  Input,
  Skeleton,
  Textarea,
} from '../components/ui'

interface AddressForm {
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

type FormErrors = Partial<Record<keyof AddressForm, string>>

const EMPTY_FORM: AddressForm = {
  alias: 'Principal',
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

function fromAddress(address: Address): AddressForm {
  return {
    alias: address.alias,
    destinatario: address.destinatario,
    telefono: address.telefono,
    calle: address.calle,
    numero: address.numero ?? '',
    colonia: address.colonia ?? '',
    ciudad: address.ciudad,
    provincia: address.provincia ?? '',
    codigoPostal: address.codigo_postal,
    pais: address.pais,
    referencia: address.referencia ?? '',
    predeterminada: address.predeterminada,
  }
}

function validateForm(form: AddressForm): FormErrors {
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
    errors.provincia = 'La provincia es demasiado larga.'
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

function extractApiError(error: unknown): {
  message: string
  fieldErrors: FormErrors
} {
  const fallback = 'No pudimos guardar la dirección. Intenta nuevamente.'
  const fieldErrors: FormErrors = {}

  if (typeof error !== 'object' || error === null || !('response' in error)) {
    return { message: fallback, fieldErrors }
  }

  const data = (
    error as {
      response?: {
        data?: {
          error?: string
          details?: { fieldErrors?: Record<string, string[] | undefined> }
        }
      }
    }
  ).response?.data

  const rawFieldErrors = data?.details?.fieldErrors
  if (rawFieldErrors) {
    const fields: Array<keyof AddressForm> = [
      'alias',
      'destinatario',
      'telefono',
      'calle',
      'numero',
      'colonia',
      'ciudad',
      'provincia',
      'codigoPostal',
      'pais',
      'referencia',
    ]

    for (const field of fields) {
      const message = rawFieldErrors[field]?.[0]
      if (message) {
        fieldErrors[field] = message
      }
    }
  }

  const hasFieldErrors = Object.keys(fieldErrors).length > 0
  return {
    message: hasFieldErrors
      ? 'Revisa los campos marcados para continuar.'
      : data?.error ?? fallback,
    fieldErrors,
  }
}

export default function AddressForm() {
  const { id } = useParams<{ id?: string }>()
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()

  const editingId = id ? Number(id) : null
  const isEditing = editingId !== null && Number.isInteger(editingId)

  const addressesQuery = useQuery({
    queryKey: ['addresses'],
    queryFn: async () => {
      const res = await api.get<Address[]>('/account/addresses')
      return res.data
    },
  })

  const address = useMemo(
    () =>
      isEditing
        ? addressesQuery.data?.find(
            (item) => item.id_direccion === editingId,
          )
        : undefined,
    [addressesQuery.data, editingId, isEditing],
  )

  const [form, setForm] = useState<AddressForm>(EMPTY_FORM)
  const [errors, setErrors] = useState<FormErrors>({})
  const [generalError, setGeneralError] = useState('')
  const [saving, setSaving] = useState(false)
  const [loadedId, setLoadedId] = useState<number | null>(null)

  useEffect(() => {
    if (!isEditing || !address) return
    if (loadedId === address.id_direccion) return

    setForm(fromAddress(address))
    setLoadedId(address.id_direccion)
    setErrors({})
  }, [address, isEditing, loadedId])

  function update<K extends keyof AddressForm>(
    field: K,
    value: AddressForm[K],
  ): void {
    setForm((current) => ({ ...current, [field]: value }))
    setGeneralError('')

    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors = validateForm(form)
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setGeneralError('Revisa los campos marcados para continuar.')
      return
    }

    setErrors({})
    setGeneralError('')
    setSaving(true)

    const payload = {
      alias: form.alias.trim(),
      destinatario: form.destinatario.trim(),
      telefono: form.telefono.trim(),
      calle: form.calle.trim(),
      numero: form.numero.trim() || null,
      colonia: form.colonia.trim() || null,
      ciudad: form.ciudad.trim(),
      provincia: form.provincia.trim() || null,
      codigo_postal: form.codigoPostal.trim(),
      pais: form.pais.trim(),
      referencia: form.referencia.trim() || null,
      predeterminada: form.predeterminada,
    }

    try {
      if (isEditing) {
        await api.put(`/account/addresses/${editingId}`, payload)
        toast.success(
          'Dirección actualizada',
          'Los cambios se guardaron correctamente.',
        )
      } else {
        await api.post('/account/addresses', payload)
        toast.success(
          'Dirección agregada',
          'Ya puedes usarla en tus próximos pedidos.',
        )
      }

      await queryClient.invalidateQueries({ queryKey: ['addresses'] })
      navigate('/account/addresses')
    } catch (error: unknown) {
      const extracted = extractApiError(error)
      setErrors(extracted.fieldErrors)
      setGeneralError(extracted.message)
    } finally {
      setSaving(false)
    }
  }

  if (isEditing && addressesQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton variant="text" className="h-8 w-1/3" />
        <Skeleton className="h-64 w-full rounded-card" />
      </div>
    )
  }

  if (isEditing && addressesQuery.isError) {
    return (
      <ErrorState
        title="No pudimos cargar la dirección"
        description="Revisa tu conexión y vuelve a intentarlo."
        onRetry={() => addressesQuery.refetch()}
      />
    )
  }

  if (isEditing && !address) {
    return (
      <ErrorState
        title="Dirección no encontrada"
        description="Puede que la dirección se haya eliminado o el enlace sea incorrecto."
        action={
          <Link
            to="/account/addresses"
            className="text-sm font-medium text-primary-dark underline underline-offset-4 dark:text-primary"
          >
            Volver a mis direcciones
          </Link>
        }
      />
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">
            {isEditing ? 'Editar dirección' : 'Nueva dirección'}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">
            {isEditing
              ? 'Actualiza los datos de entrega y guarda los cambios.'
              : 'Completa los datos para saber dónde entregar tus pedidos.'}
          </p>
        </div>

        <Link
          to="/account/addresses"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver a mis direcciones
        </Link>
      </div>

      <Card>
        <CardContent>
          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            <section>
              <h3 className="font-display text-lg font-semibold text-ink">
                Contacto
              </h3>
              <p className="mt-1 text-sm text-ink-muted">
                ¿Quién recibe el pedido y cómo podemos contactarlo?
              </p>

              <div className="mt-4 grid gap-5 sm:grid-cols-2">
                <Field
                  label="Alias"
                  htmlFor="address-alias"
                  hint="Ej. Casa, Oficina"
                  error={errors.alias}
                  required
                >
                  <Input
                    id="address-alias"
                    value={form.alias}
                    onChange={(event) => update('alias', event.target.value)}
                    placeholder="Casa"
                    error={Boolean(errors.alias)}
                    leftSlot={<Home className="h-4 w-4" aria-hidden="true" />}
                  />
                </Field>

                <Field
                  label="Destinatario"
                  htmlFor="address-destinatario"
                  error={errors.destinatario}
                  required
                >
                  <Input
                    id="address-destinatario"
                    autoComplete="name"
                    value={form.destinatario}
                    onChange={(event) =>
                      update('destinatario', event.target.value)
                    }
                    placeholder="Nombre de quien recibe"
                    error={Boolean(errors.destinatario)}
                    leftSlot={<User className="h-4 w-4" aria-hidden="true" />}
                  />
                </Field>

                <Field
                  label="Teléfono"
                  htmlFor="address-telefono"
                  hint="10 dígitos, con lada."
                  error={errors.telefono}
                  required
                >
                  <Input
                    id="address-telefono"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={form.telefono}
                    onChange={(event) =>
                      update('telefono', event.target.value)
                    }
                    placeholder="618 123 4567"
                    error={Boolean(errors.telefono)}
                    leftSlot={<Phone className="h-4 w-4" aria-hidden="true" />}
                  />
                </Field>
              </div>
            </section>

            <section className="border-t border-line pt-6">
              <h3 className="font-display text-lg font-semibold text-ink">
                Ubicación
              </h3>
              <p className="mt-1 text-sm text-ink-muted">
                Indica la dirección exacta donde entregaremos tu pedido.
              </p>

              <div className="mt-4 grid gap-5">
                <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_9rem]">
                  <Field
                    label="Calle"
                    htmlFor="address-calle"
                    error={errors.calle}
                    required
                  >
                    <Input
                      id="address-calle"
                      autoComplete="address-line1"
                      value={form.calle}
                      onChange={(event) =>
                        update('calle', event.target.value)
                      }
                      placeholder="Av. Independencia"
                      error={Boolean(errors.calle)}
                      leftSlot={
                        <MapPin className="h-4 w-4" aria-hidden="true" />
                      }
                    />
                  </Field>

                  <Field
                    label="Número"
                    htmlFor="address-numero"
                    hint="Opcional"
                    error={errors.numero}
                  >
                    <Input
                      id="address-numero"
                      value={form.numero}
                      onChange={(event) =>
                        update('numero', event.target.value)
                      }
                      placeholder="123"
                      error={Boolean(errors.numero)}
                      leftSlot={
                        <Hash className="h-4 w-4" aria-hidden="true" />
                      }
                    />
                  </Field>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field
                    label="Colonia"
                    htmlFor="address-colonia"
                    hint="Opcional"
                    error={errors.colonia}
                  >
                    <Input
                      id="address-colonia"
                      autoComplete="address-line2"
                      value={form.colonia}
                      onChange={(event) =>
                        update('colonia', event.target.value)
                      }
                      placeholder="Centro"
                      error={Boolean(errors.colonia)}
                    />
                  </Field>

                  <Field
                    label="Ciudad"
                    htmlFor="address-ciudad"
                    error={errors.ciudad}
                    required
                  >
                    <Input
                      id="address-ciudad"
                      autoComplete="address-level2"
                      value={form.ciudad}
                      onChange={(event) =>
                        update('ciudad', event.target.value)
                      }
                      placeholder="Durango"
                      error={Boolean(errors.ciudad)}
                      leftSlot={
                        <Building2 className="h-4 w-4" aria-hidden="true" />
                      }
                    />
                  </Field>
                </div>

                <div className="grid gap-5 sm:grid-cols-3">
                  <Field
                    label="Provincia / Estado"
                    htmlFor="address-provincia"
                    hint="Opcional"
                    error={errors.provincia}
                  >
                    <Input
                      id="address-provincia"
                      autoComplete="address-level1"
                      value={form.provincia}
                      onChange={(event) =>
                        update('provincia', event.target.value)
                      }
                      placeholder="Durango"
                      error={Boolean(errors.provincia)}
                    />
                  </Field>

                  <Field
                    label="Código postal"
                    htmlFor="address-codigo-postal"
                    error={errors.codigoPostal}
                    required
                  >
                    <Input
                      id="address-codigo-postal"
                      inputMode="numeric"
                      autoComplete="postal-code"
                      maxLength={5}
                      value={form.codigoPostal}
                      onChange={(event) =>
                        update(
                          'codigoPostal',
                          event.target.value.replace(/\D/g, '').slice(0, 5),
                        )
                      }
                      placeholder="34000"
                      error={Boolean(errors.codigoPostal)}
                    />
                  </Field>

                  <Field
                    label="País"
                    htmlFor="address-pais"
                    error={errors.pais}
                    required
                  >
                    <Input
                      id="address-pais"
                      autoComplete="country-name"
                      value={form.pais}
                      onChange={(event) =>
                        update('pais', event.target.value)
                      }
                      error={Boolean(errors.pais)}
                    />
                  </Field>
                </div>

                <Field
                  label="Referencia"
                  htmlFor="address-referencia"
                  hint="Opcional. Ayuda al repartidor a encontrar el lugar."
                  error={errors.referencia}
                >
                  <Textarea
                    id="address-referencia"
                    rows={3}
                    value={form.referencia}
                    onChange={(event) =>
                      update('referencia', event.target.value)
                    }
                    placeholder="Entre calles, color de la fachada, indicaciones adicionales..."
                    error={Boolean(errors.referencia)}
                  />
                </Field>
              </div>
            </section>

            <section className="border-t border-line pt-6">
              <Checkbox
                id="address-predeterminada"
                label="Usar como dirección predeterminada"
                description="Se seleccionará automáticamente al pagar."
                checked={form.predeterminada}
                onChange={(event) =>
                  update('predeterminada', event.target.checked)
                }
              />
            </section>

            {generalError && (
              <p
                role="alert"
                className="rounded-control border border-danger/30 bg-danger/10 px-3 py-2 text-sm font-medium text-danger"
              >
                {generalError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
              <Button
                type="button"
                variant="ghost"
                onClick={() => navigate('/account/addresses')}
                disabled={saving}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                loading={saving}
                leftIcon={
                  isEditing ? (
                    <Save className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  )
                }
              >
                {saving
                  ? 'Guardando…'
                  : isEditing
                    ? 'Guardar cambios'
                    : 'Agregar dirección'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

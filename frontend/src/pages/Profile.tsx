import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { CalendarDays, Mail, ShieldCheck, User } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  Input,
} from '../components/ui'

interface ProfileForm {
  nombre: string
  primerApellido: string
  segundoApellido: string
  fechaNacimiento: string
}

type FormErrors = Partial<Record<keyof ProfileForm, string>>

function extractApiError(error: unknown): {
  message: string
  fieldErrors: FormErrors
} {
  const fallback = 'No pudimos guardar tus datos. Intenta nuevamente.'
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
    const fields: Array<keyof ProfileForm> = [
      'nombre',
      'primerApellido',
      'segundoApellido',
      'fechaNacimiento',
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

function validateForm(form: ProfileForm): FormErrors {
  const errors: FormErrors = {}
  const nombre = form.nombre.trim()
  const primerApellido = form.primerApellido.trim()

  if (nombre.length < 2) {
    errors.nombre = 'Ingresa tu nombre (mínimo 2 caracteres).'
  }

  if (primerApellido.length < 2) {
    errors.primerApellido = 'Ingresa tu primer apellido (mínimo 2 caracteres).'
  }

  if (form.segundoApellido.trim().length > 80) {
    errors.segundoApellido = 'El segundo apellido es demasiado largo.'
  }

  if (form.fechaNacimiento) {
    const date = new Date(`${form.fechaNacimiento}T00:00:00`)
    if (Number.isNaN(date.getTime()) || date > new Date()) {
      errors.fechaNacimiento = 'Ingresa una fecha de nacimiento válida.'
    }
  }

  return errors
}

export default function Profile() {
  const { user, updateProfile } = useAuth()
  const toast = useToast()

  const profile = user?.profile

  const savedForm = useMemo<ProfileForm>(
    () => ({
      nombre: profile?.nombre ?? '',
      primerApellido: profile?.primer_apellido ?? '',
      segundoApellido: profile?.segundo_apellido ?? '',
      fechaNacimiento: profile?.fecha_nacimiento ?? '',
    }),
    [profile],
  )

  const [form, setForm] = useState<ProfileForm>(savedForm)
  const [errors, setErrors] = useState<FormErrors>({})
  const [generalError, setGeneralError] = useState('')
  const [saving, setSaving] = useState(false)

  const today = useMemo(() => new Date().toISOString().slice(0, 10), [])

  useEffect(() => {
    setForm(savedForm)
    setErrors({})
  }, [savedForm])

  const isDirty =
    form.nombre !== savedForm.nombre ||
    form.primerApellido !== savedForm.primerApellido ||
    form.segundoApellido !== savedForm.segundoApellido ||
    form.fechaNacimiento !== savedForm.fechaNacimiento

  function update<K extends keyof ProfileForm>(
    field: K,
    value: ProfileForm[K],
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

  function handleReset(): void {
    setForm(savedForm)
    setErrors({})
    setGeneralError('')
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

    try {
      await updateProfile({
        nombre: form.nombre.trim(),
        primerApellido: form.primerApellido.trim(),
        segundoApellido: form.segundoApellido.trim() || null,
        fechaNacimiento: form.fechaNacimiento || null,
      })
      toast.success(
        'Perfil actualizado',
        'Tus datos personales se guardaron correctamente.',
      )
    } catch (error: unknown) {
      const extracted = extractApiError(error)
      setErrors(extracted.fieldErrors)
      setGeneralError(extracted.message)
    } finally {
      setSaving(false)
    }
  }

  const roleLabel =
    user?.role === 'admin' ? 'Administrador' : 'Cliente'

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="items-start">
          <div>
            <CardTitle>Datos personales</CardTitle>
            <p className="mt-1 text-sm leading-relaxed text-ink-muted">
              Actualiza tu nombre y fecha de nacimiento. Estos datos nos ayudan
              a preparar tus pedidos.
            </p>
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="Nombre"
                htmlFor="profile-nombre"
                error={errors.nombre}
                required
              >
                <Input
                  id="profile-nombre"
                  name="nombre"
                  autoComplete="given-name"
                  value={form.nombre}
                  onChange={(event) => update('nombre', event.target.value)}
                  error={Boolean(errors.nombre)}
                  leftSlot={<User className="h-4 w-4" aria-hidden="true" />}
                />
              </Field>

              <Field
                label="Primer apellido"
                htmlFor="profile-primer-apellido"
                error={errors.primerApellido}
                required
              >
                <Input
                  id="profile-primer-apellido"
                  name="primerApellido"
                  autoComplete="family-name"
                  value={form.primerApellido}
                  onChange={(event) =>
                    update('primerApellido', event.target.value)
                  }
                  error={Boolean(errors.primerApellido)}
                  leftSlot={<User className="h-4 w-4" aria-hidden="true" />}
                />
              </Field>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="Segundo apellido"
                htmlFor="profile-segundo-apellido"
                hint="Opcional"
                error={errors.segundoApellido}
              >
                <Input
                  id="profile-segundo-apellido"
                  name="segundoApellido"
                  autoComplete="additional-name"
                  value={form.segundoApellido}
                  onChange={(event) =>
                    update('segundoApellido', event.target.value)
                  }
                  error={Boolean(errors.segundoApellido)}
                  leftSlot={<User className="h-4 w-4" aria-hidden="true" />}
                />
              </Field>

              <Field
                label="Fecha de nacimiento"
                htmlFor="profile-fecha-nacimiento"
                hint="Opcional"
                error={errors.fechaNacimiento}
              >
                <Input
                  id="profile-fecha-nacimiento"
                  name="fechaNacimiento"
                  type="date"
                  max={today}
                  value={form.fechaNacimiento}
                  onChange={(event) =>
                    update('fechaNacimiento', event.target.value)
                  }
                  error={Boolean(errors.fechaNacimiento)}
                  leftSlot={
                    <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  }
                />
              </Field>
            </div>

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
                onClick={handleReset}
                disabled={saving || !isDirty}
              >
                Descartar cambios
              </Button>
              <Button
                type="submit"
                loading={saving}
                disabled={!isDirty}
                leftIcon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
              >
                {saving ? 'Guardando…' : 'Guardar cambios'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card variant="sand">
        <CardHeader className="items-start">
          <div>
            <CardTitle>Información de la cuenta</CardTitle>
            <p className="mt-1 text-sm leading-relaxed text-ink-muted">
              Datos de acceso y estado de tu cuenta.
            </p>
          </div>
        </CardHeader>

        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Correo electrónico
              </dt>
              <dd className="mt-1 flex items-center gap-2 break-all font-medium text-ink">
                <Mail className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
                {user?.email ?? '—'}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Rol
              </dt>
              <dd className="mt-1">
                <Badge variant="olive">{roleLabel}</Badge>
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Tipo de usuario
              </dt>
              <dd className="mt-1 font-medium text-ink">
                {profile?.tipo_usuario_rel?.nombre_tipo_usuario ?? '—'}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Estado
              </dt>
              <dd className="mt-1">
                <Badge
                  variant={
                    (profile?.estado_usuario?.nombre_estado_usuario ?? '')
                      .toLowerCase() === 'activo'
                      ? 'success'
                      : 'neutral'
                  }
                >
                  {profile?.estado_usuario?.nombre_estado_usuario ?? '—'}
                </Badge>
              </dd>
            </div>
          </dl>

          <p className="mt-5 text-xs leading-relaxed text-ink-muted">
            Para cambiar tu correo electrónico, contacta al equipo de soporte.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

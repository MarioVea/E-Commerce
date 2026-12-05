import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  Eye,
  EyeOff,
  Heart,
  Mail,
  PackageCheck,
  ShieldCheck,
  User,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { Button, Field, Input } from '../components/ui'

interface RegisterForm {
  nombre: string
  primerApellido: string
  segundoApellido: string
  fechaNacimiento: string
  email: string
  password: string
  confirmPassword: string
}

type FormErrors = Partial<Record<keyof RegisterForm, string>>

const initialForm: RegisterForm = {
  nombre: '',
  primerApellido: '',
  segundoApellido: '',
  fechaNacimiento: '',
  email: '',
  password: '',
  confirmPassword: '',
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const benefits = [
  {
    icon: PackageCheck,
    title: 'Compra fácil y segura',
    description: 'Guarda tus datos y da seguimiento a cada pedido.',
  },
  {
    icon: Heart,
    title: 'Tu lista de deseos',
    description: 'Guarda tus gorras favoritas para comprarlas después.',
  },
  {
    icon: ShieldCheck,
    title: 'Cuenta protegida',
    description: 'Tus contraseñas y datos personales viajan cifrados.',
  },
]

function validateForm(form: RegisterForm): FormErrors {
  const errors: FormErrors = {}
  const nombre = form.nombre.trim()
  const primerApellido = form.primerApellido.trim()
  const segundoApellido = form.segundoApellido.trim()
  const email = form.email.trim()

  if (nombre.length < 2) {
    errors.nombre = 'Ingresa tu nombre (mínimo 2 caracteres).'
  }

  if (primerApellido.length < 2) {
    errors.primerApellido = 'Ingresa tu primer apellido (mínimo 2 caracteres).'
  }

  if (segundoApellido.length > 80) {
    errors.segundoApellido = 'El segundo apellido es demasiado largo.'
  }

  if (form.fechaNacimiento) {
    const date = new Date(`${form.fechaNacimiento}T00:00:00`)
    if (Number.isNaN(date.getTime()) || date > new Date()) {
      errors.fechaNacimiento = 'Ingresa una fecha de nacimiento válida.'
    }
  }

  if (!email) {
    errors.email = 'Ingresa tu correo electrónico.'
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Ingresa un correo electrónico válido.'
  } else if (email.length > 254) {
    errors.email = 'El correo electrónico es demasiado largo.'
  }

  if (form.password.length < 8) {
    errors.password = 'La contraseña debe tener al menos 8 caracteres.'
  } else if (form.password.length > 72) {
    errors.password = 'La contraseña no puede superar los 72 caracteres.'
  }

  if (!form.confirmPassword) {
    errors.confirmPassword = 'Confirma tu contraseña.'
  } else if (form.confirmPassword !== form.password) {
    errors.confirmPassword = 'Las contraseñas no coinciden.'
  }

  return errors
}

function extractApiError(error: unknown): {
  message: string
  fieldErrors: FormErrors
} {
  const fallback = 'No pudimos crear tu cuenta. Intenta nuevamente.'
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
    const fields: Array<keyof RegisterForm> = [
      'nombre',
      'primerApellido',
      'segundoApellido',
      'fechaNacimiento',
      'email',
      'password',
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

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState<RegisterForm>(initialForm)
  const [errors, setErrors] = useState<FormErrors>({})
  const [generalError, setGeneralError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const today = useMemo(() => new Date().toISOString().slice(0, 10), [])

  function update<K extends keyof RegisterForm>(
    field: K,
    value: RegisterForm[K],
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
    setLoading(true)

    try {
      await register({
        email: form.email.trim(),
        password: form.password,
        nombre: form.nombre.trim(),
        primerApellido: form.primerApellido.trim(),
        segundoApellido: form.segundoApellido.trim() || undefined,
        fechaNacimiento: form.fechaNacimiento || undefined,
      })
      navigate('/')
    } catch (error: unknown) {
      const extracted = extractApiError(error)
      setErrors(extracted.fieldErrors)
      setGeneralError(extracted.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="overflow-hidden rounded-panel border border-line bg-cream shadow-card lg:grid lg:grid-cols-[1.05fr_1fr]">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-olive px-8 py-10 text-cream lg:flex xl:px-10">
          <div
            className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/25 blur-2xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-20 -left-10 h-52 w-52 rounded-full bg-warning/20 blur-2xl"
            aria-hidden="true"
          />

          <div className="relative">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-control font-display text-lg font-bold tracking-tight text-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream focus-visible:ring-offset-2 focus-visible:ring-offset-primary-dark"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-cream font-display text-sm font-bold text-primary shadow-soft">
                GS
              </span>
              Gorras Store
            </Link>

            <p className="mt-10 text-xs font-semibold uppercase tracking-[0.2em] text-cream/85">
              Nueva cuenta
            </p>
            <h2 className="mt-3 max-w-sm font-display text-3xl font-bold leading-tight xl:text-4xl">
              Únete a la comunidad de gorras
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-cream/80">
              Crea tu cuenta para guardar favoritos, completar tus compras más
              rápido y revisar tus pedidos cuando quieras.
            </p>

            <ul className="mt-8 space-y-5">
              {benefits.map((benefit) => (
                <li key={benefit.title} className="flex items-start gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-cream/10 text-cream">
                    <benefit.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-cream">
                      {benefit.title}
                    </p>
                    <p className="mt-0.5 text-sm leading-relaxed text-cream/75">
                      {benefit.description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <p className="relative mt-10 text-xs text-cream/80">
            Gorras urbanas y streetwear con stock real.
          </p>
        </aside>

        <div className="px-5 py-8 sm:px-8 sm:py-10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
              Regístrate
            </p>
            <Link
              to="/login"
              className="text-sm font-medium text-ink-muted underline-offset-4 transition-colors hover:text-primary hover:underline"
            >
              ¿Ya tienes cuenta?
            </Link>
          </div>

          <h1 className="mt-4 font-display text-3xl font-bold text-ink sm:text-4xl">
            Crea tu cuenta
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Solo necesitas unos segundos. Los campos con{' '}
            <span className="text-danger" aria-hidden="true">
              *
            </span>{' '}
            son obligatorios.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="Nombre"
                htmlFor="register-nombre"
                error={errors.nombre}
                required
              >
                <Input
                  id="register-nombre"
                  name="nombre"
                  autoComplete="given-name"
                  value={form.nombre}
                  onChange={(event) => update('nombre', event.target.value)}
                  placeholder="Ana"
                  error={Boolean(errors.nombre)}
                  leftSlot={<User className="h-4 w-4" aria-hidden="true" />}
                />
              </Field>

              <Field
                label="Primer apellido"
                htmlFor="register-primer-apellido"
                error={errors.primerApellido}
                required
              >
                <Input
                  id="register-primer-apellido"
                  name="primerApellido"
                  autoComplete="family-name"
                  value={form.primerApellido}
                  onChange={(event) =>
                    update('primerApellido', event.target.value)
                  }
                  placeholder="García"
                  error={Boolean(errors.primerApellido)}
                  leftSlot={<User className="h-4 w-4" aria-hidden="true" />}
                />
              </Field>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="Segundo apellido"
                htmlFor="register-segundo-apellido"
                hint="Opcional"
                error={errors.segundoApellido}
              >
                <Input
                  id="register-segundo-apellido"
                  name="segundoApellido"
                  autoComplete="additional-name"
                  value={form.segundoApellido}
                  onChange={(event) =>
                    update('segundoApellido', event.target.value)
                  }
                  placeholder="López"
                  error={Boolean(errors.segundoApellido)}
                  leftSlot={<User className="h-4 w-4" aria-hidden="true" />}
                />
              </Field>

              <Field
                label="Fecha de nacimiento"
                htmlFor="register-fecha-nacimiento"
                hint="Opcional"
                error={errors.fechaNacimiento}
              >
                <Input
                  id="register-fecha-nacimiento"
                  name="fechaNacimiento"
                  type="date"
                  max={today}
                  value={form.fechaNacimiento}
                  onChange={(event) =>
                    update('fechaNacimiento', event.target.value)
                  }
                  error={Boolean(errors.fechaNacimiento)}
                  leftSlot={<CalendarDays className="h-4 w-4" aria-hidden="true" />}
                />
              </Field>
            </div>

            <Field
              label="Correo electrónico"
              htmlFor="register-email"
              error={errors.email}
              required
            >
              <Input
                id="register-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={form.email}
                onChange={(event) => update('email', event.target.value)}
                placeholder="tucorreo@ejemplo.com"
                error={Boolean(errors.email)}
                leftSlot={<Mail className="h-4 w-4" aria-hidden="true" />}
              />
            </Field>

            <Field
              label="Contraseña"
              htmlFor="register-password"
              hint="Mínimo 8 caracteres."
              error={errors.password}
              required
            >
              <Input
                id="register-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.password}
                onChange={(event) => update('password', event.target.value)}
                placeholder="Crea una contraseña segura"
                error={Boolean(errors.password)}
                leftSlot={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
                rightSlot={
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={
                      showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                    }
                    className="rounded p-0.5 text-ink-muted transition-colors hover:text-ink focus:outline-none focus-visible:shadow-focus"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                }
              />
            </Field>

            <Field
              label="Confirmar contraseña"
              htmlFor="register-confirm-password"
              error={errors.confirmPassword}
              required
            >
              <Input
                id="register-confirm-password"
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={(event) =>
                  update('confirmPassword', event.target.value)
                }
                placeholder="Repite tu contraseña"
                error={Boolean(errors.confirmPassword)}
                leftSlot={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
                rightSlot={
                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword((value) => !value)
                    }
                    aria-label={
                      showConfirmPassword
                        ? 'Ocultar confirmación de contraseña'
                        : 'Mostrar confirmación de contraseña'
                    }
                    className="rounded p-0.5 text-ink-muted transition-colors hover:text-ink focus:outline-none focus-visible:shadow-focus"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                }
              />
            </Field>

            {generalError && (
              <p
                role="alert"
                className="rounded-control border border-danger/30 bg-danger/10 px-3 py-2 text-sm font-medium text-danger"
              >
                {generalError}
              </p>
            )}

            <Button type="submit" fullWidth size="lg" loading={loading}>
              {loading ? 'Creando cuenta…' : 'Crear mi cuenta'}
            </Button>

            <p className="text-center text-xs leading-relaxed text-ink-muted">
              Al crear tu cuenta aceptas nuestras políticas de compra y el
              tratamiento de tus datos personales.
            </p>
          </form>

          <p className="mt-6 text-center text-sm text-ink-muted lg:hidden">
            ¿Ya tienes cuenta?{' '}
            <Link
              to="/login"
              className="font-medium text-primary-dark underline underline-offset-4 dark:text-primary"
            >
              Inicia sesión
            </Link>
          </p>
        </div>
      </div>
    </section>
  )
}

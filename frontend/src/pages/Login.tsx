import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Eye,
  EyeOff,
  Heart,
  Lock,
  Mail,
  PackageCheck,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { Button, Field, Input } from '../components/ui'

interface LoginForm {
  email: string
  password: string
}

type FormErrors = Partial<Record<keyof LoginForm, string>>

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const benefits = [
  {
    icon: PackageCheck,
    title: 'Tus pedidos, siempre a mano',
    description: 'Consulta el estado de cada compra desde tu cuenta.',
  },
  {
    icon: Heart,
    title: 'Favoritos guardados',
    description: 'Encuentra otra vez las gorras que te gustaron.',
  },
  {
    icon: ShieldCheck,
    title: 'Acceso protegido',
    description: 'Tu sesión se mantiene segura en este dispositivo.',
  },
]

function validateForm(form: LoginForm): FormErrors {
  const errors: FormErrors = {}
  const email = form.email.trim()

  if (!email) {
    errors.email = 'Ingresa tu correo electrónico.'
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Ingresa un correo electrónico válido.'
  }

  if (!form.password) {
    errors.password = 'Ingresa tu contraseña.'
  }

  return errors
}

function readApiError(error: unknown): string {
  const fallback = 'No pudimos iniciar sesión. Verifica tus datos e inténtalo de nuevo.'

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

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const redirectTo =
    (location.state as { from?: string } | null)?.from ?? '/'

  const [form, setForm] = useState<LoginForm>({ email: '', password: '' })
  const [errors, setErrors] = useState<FormErrors>({})
  const [generalError, setGeneralError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  function update<K extends keyof LoginForm>(
    field: K,
    value: LoginForm[K],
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
      await login(form.email.trim(), form.password)
      navigate(redirectTo, { replace: true })
    } catch (error: unknown) {
      setGeneralError(readApiError(error))
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="overflow-hidden rounded-panel border border-line bg-cream shadow-card lg:grid lg:grid-cols-[1fr_1.05fr]">
        <div className="order-2 px-5 py-8 sm:px-8 sm:py-10 lg:order-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
              Bienvenido
            </p>
            <Link
              to="/register"
              className="text-sm font-medium text-ink-muted underline-offset-4 transition-colors hover:text-primary hover:underline"
            >
              ¿No tienes cuenta?
            </Link>
          </div>

          <h1 className="mt-4 font-display text-3xl font-bold text-ink sm:text-4xl">
            Inicia sesión
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Accede para continuar con tu compra, revisar tus pedidos y guardar
            tus gorras favoritas.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
            <Field
              label="Correo electrónico"
              htmlFor="login-email"
              error={errors.email}
              required
            >
              <Input
                id="login-email"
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
              htmlFor="login-password"
              error={errors.password}
              required
            >
              <Input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={form.password}
                onChange={(event) => update('password', event.target.value)}
                placeholder="Tu contraseña"
                error={Boolean(errors.password)}
                leftSlot={<Lock className="h-4 w-4" aria-hidden="true" />}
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

            <div className="flex justify-end">
              <Link
                to="/forgot-password"
                className="text-sm font-medium text-primary-dark underline-offset-4 transition-colors hover:text-primary hover:underline dark:text-primary"
              >
                ¿Olvidaste tu contraseña?
              </Link>
            </div>

            {generalError && (
              <p
                role="alert"
                className="rounded-control border border-danger/30 bg-danger/10 px-3 py-2 text-sm font-medium text-danger"
              >
                {generalError}
              </p>
            )}

            <Button
              type="submit"
              fullWidth
              size="lg"
              loading={loading}
              rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            >
              {loading ? 'Ingresando…' : 'Entrar a mi cuenta'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-muted lg:hidden">
            ¿No tienes cuenta?{' '}
            <Link
              to="/register"
              className="font-medium text-primary-dark underline underline-offset-4 dark:text-primary"
            >
              Regístrate
            </Link>
          </p>
        </div>

        <aside className="relative order-1 hidden flex-col justify-between overflow-hidden bg-olive px-8 py-10 text-cream lg:order-2 lg:flex xl:px-10">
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
              Tu cuenta
            </p>
            <h2 className="mt-3 max-w-sm font-display text-3xl font-bold leading-tight xl:text-4xl">
              Hola de nuevo, nos alegra verte
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-cream/80">
              Todo lo que necesitas para seguir comprando gorras urbanas y
              streetwear con stock real.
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
      </div>
    </section>
  )
}

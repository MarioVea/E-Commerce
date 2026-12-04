import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  KeyRound,
  Mail,
  MailCheck,
  Send,
} from 'lucide-react'
import { api } from '../services/api'
import { Button, Field, Input } from '../components/ui'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function readApiError(error: unknown): string {
  const fallback =
    'No pudimos enviar el correo de recuperación. Inténtalo más tarde.'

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

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [generalError, setGeneralError] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmed = email.trim()

    if (!trimmed) {
      setFieldError('Ingresa tu correo electrónico.')
      return
    }

    if (!EMAIL_PATTERN.test(trimmed)) {
      setFieldError('Ingresa un correo electrónico válido.')
      return
    }

    setFieldError('')
    setGeneralError('')
    setLoading(true)

    try {
      await api.post<{ message: string }>('/auth/forgot-password', {
        email: trimmed,
      })
      setSent(true)
      setGeneralError('')
    } catch (error: unknown) {
      setGeneralError(readApiError(error))
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="mx-auto max-w-xl px-4 py-10 sm:py-16">
      <div className="rounded-panel border border-line bg-cream p-6 shadow-card sm:p-8">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver a iniciar sesión
        </Link>

        {sent ? (
          <div className="mt-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success/15 text-success">
              <MailCheck className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="mt-5 font-display text-2xl font-bold text-ink sm:text-3xl">
              Revisa tu correo
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              Si <span className="font-medium text-ink">{email.trim()}</span>{' '}
              está registrado, recibirás un enlace para restablecer tu
              contraseña. Revisa también la carpeta de spam.
            </p>
            <p className="mt-2 text-xs text-ink-muted">
              El enlace puede tardar unos minutos en llegar.
            </p>

            <div className="mt-7 flex flex-col gap-3">
              <Link
                to="/login"
                className="inline-flex h-11 items-center justify-center rounded-control bg-primary px-4 text-sm font-semibold text-cream transition-colors hover:bg-primary-dark focus:outline-none focus-visible:shadow-focus"
              >
                Volver a iniciar sesión
              </Link>
              <Button
                variant="ghost"
                onClick={() => {
                  setSent(false)
                  setEmail('')
                }}
              >
                Usar otro correo
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-7 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <KeyRound className="h-6 w-6" aria-hidden="true" />
            </div>

            <h1 className="mt-5 font-display text-2xl font-bold text-ink sm:text-3xl">
              Recupera tu contraseña
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Ingresa el correo con el que creaste tu cuenta y te enviaremos un
              enlace seguro para crear una nueva contraseña.
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
              <Field
                label="Correo electrónico"
                htmlFor="forgot-email"
                error={fieldError}
                required
              >
                <Input
                  id="forgot-email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoFocus
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    if (fieldError) setFieldError('')
                    if (generalError) setGeneralError('')
                  }}
                  placeholder="tucorreo@ejemplo.com"
                  error={Boolean(fieldError)}
                  leftSlot={<Mail className="h-4 w-4" aria-hidden="true" />}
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

              <Button
                type="submit"
                fullWidth
                size="lg"
                loading={loading}
                leftIcon={<Send className="h-4 w-4" aria-hidden="true" />}
              >
                {loading ? 'Enviando enlace…' : 'Enviar enlace de recuperación'}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-ink-muted">
              ¿No tienes cuenta?{' '}
              <Link
                to="/register"
                className="font-medium text-primary-dark underline underline-offset-4 dark:text-primary"
              >
                Regístrate
              </Link>
            </p>
          </>
        )}
      </div>

      <p className="mt-6 text-center text-xs leading-relaxed text-ink-muted">
        Por seguridad, no revelamos si un correo está registrado o no.
      </p>
    </section>
  )
}

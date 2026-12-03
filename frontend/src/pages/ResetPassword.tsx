import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
} from 'lucide-react'
import { api } from '../services/api'
import { Button, Field, Input } from '../components/ui'

interface RecoveryTokens {
  accessToken: string
  refreshToken: string
}

type RecoveryState =
  | { status: 'ready'; tokens: RecoveryTokens }
  | { status: 'invalid'; message: string }

function parseRecoveryTokens(): RecoveryState {
  if (typeof window === 'undefined') {
    return {
      status: 'invalid',
      message: 'No pudimos leer el enlace de recuperación.',
    }
  }

  const hashParams = new URLSearchParams(
    window.location.hash.replace(/^#/, ''),
  )
  const searchParams = new URLSearchParams(window.location.search)

  const errorDescription =
    hashParams.get('error_description') ?? searchParams.get('error_description')

  if (errorDescription) {
    return { status: 'invalid', message: errorDescription }
  }

  const accessToken =
    hashParams.get('access_token') ?? searchParams.get('access_token')
  const refreshToken =
    hashParams.get('refresh_token') ?? searchParams.get('refresh_token')

  if (!accessToken || !refreshToken) {
    return {
      status: 'invalid',
      message:
        'El enlace de recuperación es inválido o ya expiró. Solicita uno nuevo para continuar.',
    }
  }

  return {
    status: 'ready',
    tokens: { accessToken, refreshToken },
  }
}

function readApiError(error: unknown): string {
  const fallback =
    'No pudimos actualizar tu contraseña. Inténtalo de nuevo.'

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

export default function ResetPassword() {
  const [recovery] = useState<RecoveryState>(() => parseRecoveryTokens())

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<{
    password?: string
    confirmPassword?: string
  }>({})
  const [generalError, setGeneralError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  useEffect(() => {
    if (recovery.status !== 'ready') return
    if (!window.location.hash && !window.location.search) return

    window.history.replaceState(null, '', window.location.pathname)
  }, [recovery.status])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (recovery.status !== 'ready') return

    const nextErrors: { password?: string; confirmPassword?: string } = {}

    if (password.length < 8) {
      nextErrors.password = 'La contraseña debe tener al menos 8 caracteres.'
    } else if (password.length > 72) {
      nextErrors.password = 'La contraseña no puede superar los 72 caracteres.'
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Confirma tu nueva contraseña.'
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Las contraseñas no coinciden.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setGeneralError('Revisa los campos marcados para continuar.')
      return
    }

    setErrors({})
    setGeneralError('')
    setLoading(true)

    try {
      await api.post('/auth/reset-password', {
        accessToken: recovery.tokens.accessToken,
        refreshToken: recovery.tokens.refreshToken,
        password,
      })
      setSuccess(true)
      setPassword('')
      setConfirmPassword('')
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

        {recovery.status === 'invalid' && (
          <div className="mt-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-danger/10 text-danger">
              <AlertTriangle className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="mt-5 font-display text-2xl font-bold text-ink sm:text-3xl">
              Enlace no válido
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              {recovery.message}
            </p>
            <Link
              to="/forgot-password"
              className="mt-7 inline-flex h-11 items-center justify-center rounded-control bg-primary px-4 text-sm font-semibold text-cream transition-colors hover:bg-primary-dark focus:outline-none focus-visible:shadow-focus"
            >
              Solicitar un enlace nuevo
            </Link>
          </div>
        )}

        {recovery.status === 'ready' && success && (
          <div className="mt-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success/15 text-success">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="mt-5 font-display text-2xl font-bold text-ink sm:text-3xl">
              Contraseña actualizada
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              Tu contraseña se cambió correctamente. Ya puedes iniciar sesión
              con tus nuevas credenciales.
            </p>
            <Link
              to="/login"
              className="mt-7 inline-flex h-11 items-center justify-center rounded-control bg-primary px-4 text-sm font-semibold text-cream transition-colors hover:bg-primary-dark focus:outline-none focus-visible:shadow-focus"
            >
              Iniciar sesión
            </Link>
          </div>
        )}

        {recovery.status === 'ready' && !success && (
          <>
            <div className="mt-7 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </div>

            <h1 className="mt-5 font-display text-2xl font-bold text-ink sm:text-3xl">
              Crea una nueva contraseña
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Elige una contraseña segura de al menos 8 caracteres. La usarás
              para acceder a tu cuenta.
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
              <Field
                label="Nueva contraseña"
                htmlFor="reset-password"
                hint="Mínimo 8 caracteres."
                error={errors.password}
                required
              >
                <Input
                  id="reset-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  autoFocus
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    if (errors.password) {
                      setErrors((current) => ({
                        ...current,
                        password: undefined,
                      }))
                    }
                    if (generalError) setGeneralError('')
                  }}
                  placeholder="Tu nueva contraseña"
                  error={Boolean(errors.password)}
                  leftSlot={<Lock className="h-4 w-4" aria-hidden="true" />}
                  rightSlot={
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={
                        showPassword
                          ? 'Ocultar contraseña'
                          : 'Mostrar contraseña'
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
                htmlFor="reset-confirm-password"
                error={errors.confirmPassword}
                required
              >
                <Input
                  id="reset-confirm-password"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value)
                    if (errors.confirmPassword) {
                      setErrors((current) => ({
                        ...current,
                        confirmPassword: undefined,
                      }))
                    }
                    if (generalError) setGeneralError('')
                  }}
                  placeholder="Repite tu nueva contraseña"
                  error={Boolean(errors.confirmPassword)}
                  leftSlot={<Lock className="h-4 w-4" aria-hidden="true" />}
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

              <Button
                type="submit"
                fullWidth
                size="lg"
                loading={loading}
                leftIcon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
              >
                {loading ? 'Actualizando contraseña…' : 'Guardar contraseña'}
              </Button>
            </form>
          </>
        )}
      </div>

      <p className="mt-6 text-center text-xs leading-relaxed text-ink-muted">
        Por seguridad, el enlace de recuperación caduca después de un tiempo.
      </p>
    </section>
  )
}

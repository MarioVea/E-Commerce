import { useEffect, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  Clock,
  HelpCircle,
  LifeBuoy,
  Mail,
  MessageSquare,
  Send,
  User as UserIcon,
} from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import type { Order, SupportRequest } from '../types'
import { cn } from '../utils/cn'
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  Input,
  Select,
  Textarea,
} from '../components/ui'
import { buttonBaseClasses, buttonVariantClasses } from '../components/ui/buttonStyles'
import { formatOrderNumber } from '../utils/orders'
import { getSupportStatus } from '../utils/support'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface SupportFormErrors {
  nombre?: string
  correo?: string
  asunto?: string
  mensaje?: string
}

const QUICK_TOPICS = [
  {
    title: 'Envíos y tiempos de entrega',
    detail:
      'Los pedidos se despachan en 24 a 48 horas hábiles y puedes seguir la guía desde Mis pedidos.',
  },
  {
    title: 'Cambios y devoluciones',
    detail:
      'Tienes hasta 30 días después de la entrega para iniciar una devolución desde el detalle de tu pedido.',
  },
  {
    title: 'Pagos y promociones',
    detail:
      'Si tuviste algún problema al aplicar un cupón o confirmar tu pago, indícanos el número de pedido.',
  },
]

function readApiError(error: unknown): string {
  const fallback =
    'No pudimos enviar tu solicitud de soporte. Inténtalo de nuevo en unos momentos.'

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

export default function Support() {
  const { user } = useAuth()
  const toast = useToast()
  const queryClient = useQueryClient()

  const defaultName = user?.profile
    ? [
        user.profile.nombre,
        user.profile.primer_apellido,
        user.profile.segundo_apellido,
      ]
        .filter(Boolean)
        .join(' ')
    : user?.fullName ?? ''
  const defaultEmail = user?.email ?? ''

  const [nombre, setNombre] = useState(defaultName)
  const [correo, setCorreo] = useState(defaultEmail)
  const [prefilledUser, setPrefilledUser] = useState(Boolean(user))
  const [asunto, setAsunto] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [orderId, setOrderId] = useState('')
  const [errors, setErrors] = useState<SupportFormErrors>({})
  const [generalError, setGeneralError] = useState('')
  const [createdRequest, setCreatedRequest] = useState<SupportRequest | null>(
    null,
  )

  useEffect(() => {
    if (prefilledUser || !user) return
    if (defaultName) setNombre((current) => current || defaultName)
    if (defaultEmail) setCorreo((current) => current || defaultEmail)
    setPrefilledUser(true)
  }, [prefilledUser, user, defaultName, defaultEmail])

  const ordersQuery = useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      const response = await api.get<Order[]>('/orders')
      return response.data
    },
    enabled: Boolean(user),
  })

  const createSupport = useMutation({
    mutationFn: async (payload: {
      nombre_contacto: string
      correo_contacto: string
      asunto: string
      mensaje: string
      id_venta?: number
    }) => {
      const response = await api.post<{
        message: string
        solicitud: SupportRequest
      }>('/support', payload)
      return response.data.solicitud
    },
    onSuccess: (solicitud) => {
      setCreatedRequest(solicitud)
      setGeneralError('')
      setErrors({})
      queryClient.invalidateQueries({ queryKey: ['support-requests'] })
      toast.success(
        'Mensaje enviado',
        'Nuestro equipo revisará tu solicitud y te responderá pronto.',
      )
    },
    onError: (error: unknown) => {
      setGeneralError(readApiError(error))
    },
  })

  function clearFieldError(field: keyof SupportFormErrors): void {
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
    setGeneralError('')
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()

    const trimmedNombre = nombre.trim()
    const trimmedCorreo = correo.trim()
    const trimmedAsunto = asunto.trim()
    const trimmedMensaje = mensaje.trim()

    const nextErrors: SupportFormErrors = {}

    if (trimmedNombre.length < 2) {
      nextErrors.nombre = 'Ingresa tu nombre (al menos 2 caracteres).'
    } else if (trimmedNombre.length > 120) {
      nextErrors.nombre = 'El nombre no puede superar los 120 caracteres.'
    }

    if (!trimmedCorreo) {
      nextErrors.correo = 'Ingresa tu correo electrónico.'
    } else if (!EMAIL_PATTERN.test(trimmedCorreo)) {
      nextErrors.correo = 'Ingresa un correo electrónico válido.'
    } else if (trimmedCorreo.length > 150) {
      nextErrors.correo = 'El correo no puede superar los 150 caracteres.'
    }

    if (trimmedAsunto.length < 3) {
      nextErrors.asunto = 'El asunto debe tener al menos 3 caracteres.'
    } else if (trimmedAsunto.length > 200) {
      nextErrors.asunto = 'El asunto no puede superar los 200 caracteres.'
    }

    if (trimmedMensaje.length < 10) {
      nextErrors.mensaje = 'El mensaje debe tener al menos 10 caracteres.'
    } else if (trimmedMensaje.length > 3000) {
      nextErrors.mensaje = 'El mensaje no puede superar los 3000 caracteres.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setGeneralError('Revisa los campos marcados antes de enviar.')
      return
    }

    const parsedOrderId = Number(orderId)

    createSupport.mutate({
      nombre_contacto: trimmedNombre,
      correo_contacto: trimmedCorreo,
      asunto: trimmedAsunto,
      mensaje: trimmedMensaje,
      ...(user && Number.isInteger(parsedOrderId) && parsedOrderId > 0
        ? { id_venta: parsedOrderId }
        : {}),
    })
  }

  function handleReset(): void {
    setCreatedRequest(null)
    setAsunto('')
    setMensaje('')
    setOrderId('')
    setErrors({})
    setGeneralError('')
  }

  const orders = ordersQuery.data ?? []

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Breadcrumbs
        items={[{ label: 'Inicio', to: '/' }, { label: 'Soporte' }]}
      />

      <header className="mt-5 max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
          Atención al cliente
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          ¿En qué podemos ayudarte?
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-base">
          Escríbenos tus dudas sobre tallas, envíos, pedidos o devoluciones. Te
          responderemos directamente al correo que indiques.
        </p>
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start">
        {createdRequest ? (
          <Card>
            <CardContent className="py-4 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success/15 text-success">
                <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
              </div>
              <h2 className="mt-5 font-display text-2xl font-bold text-ink">
                Solicitud enviada
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
                Recibimos tu mensaje correctamente. Te enviaremos seguimiento a{' '}
                <span className="font-medium text-ink">
                  {createdRequest.correo_contacto}
                </span>
                .
              </p>

              <dl className="mx-auto mt-6 grid max-w-md gap-3 rounded-card border border-line bg-sand/40 p-4 text-left text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Folio</dt>
                  <dd className="font-semibold text-ink">
                    #{createdRequest.id_solicitud}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Estado</dt>
                  <dd>
                    <Badge variant={getSupportStatus(createdRequest.estado).variant}>
                      {getSupportStatus(createdRequest.estado).label}
                    </Badge>
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-ink-muted">Asunto</dt>
                  <dd className="text-right font-medium text-ink">
                    {createdRequest.asunto}
                  </dd>
                </div>
              </dl>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                {user && (
                  <Link
                    to="/account/support"
                    className={cn(
                      buttonBaseClasses,
                      buttonVariantClasses.primary,
                      'h-10 px-4 text-sm',
                    )}
                  >
                    Ver mis solicitudes
                  </Link>
                )}
                <Button variant={user ? 'secondary' : 'primary'} onClick={handleReset}>
                  Enviar otra consulta
                </Button>
                <Link
                  to="/catalog"
                  className={cn(
                    buttonBaseClasses,
                    buttonVariantClasses.ghost,
                    'h-10 px-4 text-sm',
                  )}
                >
                  Explorar catálogo
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <MessageSquare className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <CardTitle>Envíanos un mensaje</CardTitle>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Completa el formulario y te contactaremos lo antes posible.
                  </p>
                </div>
              </div>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field
                    label="Nombre completo"
                    htmlFor="support-name"
                    error={errors.nombre}
                    required
                  >
                    <Input
                      id="support-name"
                      name="nombre"
                      type="text"
                      autoComplete="name"
                      placeholder="Tu nombre"
                      value={nombre}
                      error={Boolean(errors.nombre)}
                      leftSlot={<UserIcon className="h-4 w-4" aria-hidden="true" />}
                      onChange={(event) => {
                        setNombre(event.target.value)
                        clearFieldError('nombre')
                      }}
                    />
                  </Field>

                  <Field
                    label="Correo electrónico"
                    htmlFor="support-email"
                    error={errors.correo}
                    required
                  >
                    <Input
                      id="support-email"
                      name="correo"
                      type="email"
                      autoComplete="email"
                      placeholder="tu@correo.com"
                      value={correo}
                      error={Boolean(errors.correo)}
                      leftSlot={<Mail className="h-4 w-4" aria-hidden="true" />}
                      onChange={(event) => {
                        setCorreo(event.target.value)
                        clearFieldError('correo')
                      }}
                    />
                  </Field>
                </div>

                {user && orders.length > 0 && (
                  <Field
                    label="Pedido relacionado (opcional)"
                    htmlFor="support-order"
                    hint="Si tu consulta es sobre una compra específica, puedes seleccionarla aquí."
                  >
                    <Select
                      id="support-order"
                      name="id_venta"
                      value={orderId}
                      onChange={(event) => setOrderId(event.target.value)}
                    >
                      <option value="">Ninguno / Consulta general</option>
                      {orders.map((order) => (
                        <option key={order.id_venta} value={order.id_venta}>
                          {formatOrderNumber(order)} —{' '}
                          {order.estado_venta?.nombre_estado ?? 'Pedido'}
                        </option>
                      ))}
                    </Select>
                  </Field>
                )}

                {user && ordersQuery.isError && (
                  <p
                    role="alert"
                    className="rounded-control border border-warning/30 bg-warning/10 px-3.5 py-2.5 text-sm text-ink"
                  >
                    No pudimos cargar tus pedidos. Puedes enviar la consulta sin
                    asociarla a una compra.
                  </p>
                )}

                <Field
                  label="Asunto"
                  htmlFor="support-subject"
                  error={errors.asunto}
                  required
                >
                  <Input
                    id="support-subject"
                    name="asunto"
                    type="text"
                    placeholder="Ej. Consulta sobre mi envío o talla"
                    value={asunto}
                    error={Boolean(errors.asunto)}
                    onChange={(event) => {
                      setAsunto(event.target.value)
                      clearFieldError('asunto')
                    }}
                  />
                </Field>

                <Field
                  label="Mensaje"
                  htmlFor="support-message"
                  error={errors.mensaje}
                  hint={`${mensaje.trim().length}/3000 caracteres`}
                  required
                >
                  <Textarea
                    id="support-message"
                    name="mensaje"
                    rows={5}
                    placeholder="Cuéntanos con detalle cómo podemos ayudarte..."
                    value={mensaje}
                    error={Boolean(errors.mensaje)}
                    onChange={(event) => {
                      setMensaje(event.target.value)
                      clearFieldError('mensaje')
                    }}
                  />
                </Field>

                {generalError && (
                  <p
                    role="alert"
                    className="rounded-control border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
                  >
                    {generalError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <p className="text-xs text-ink-muted">
                    Tiempo estimado de respuesta: menos de 24 horas hábiles.
                  </p>
                  <Button
                    type="submit"
                    loading={createSupport.isPending}
                    leftIcon={<Send className="h-4 w-4" aria-hidden="true" />}
                  >
                    Enviar mensaje
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <aside className="space-y-4">
          <Card variant="sand">
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-olive/15 text-olive">
                  <Clock className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-base font-semibold text-ink">
                    Horario de atención
                  </h2>
                  <p className="mt-1 text-sm text-ink-muted">
                    Lunes a viernes de 9:00 a 18:00 h.
                  </p>
                </div>
              </div>

              <div className="border-t border-line pt-4">
                {user ? (
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <LifeBuoy className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-display text-sm font-semibold text-ink">
                        Consulta tus solicitudes anteriores
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                        Revisa el estado y las respuestas de tus tickets en tu
                        cuenta.
                      </p>
                      <Link
                        to="/account/support"
                        className="mt-2.5 inline-flex text-sm font-medium text-primary-dark underline underline-offset-4 hover:text-primary dark:text-primary"
                      >
                        Ir a mis solicitudes
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <LifeBuoy className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-display text-sm font-semibold text-ink">
                        ¿Ya tienes cuenta?
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                        Inicia sesión para vincular tu pedido y dar seguimiento
                        a tus solicitudes.
                      </p>
                      <Link
                        to="/login"
                        className="mt-2.5 inline-flex text-sm font-medium text-primary-dark underline underline-offset-4 hover:text-primary dark:text-primary"
                      >
                        Iniciar sesión
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <HelpCircle
                  className="h-5 w-5 text-primary"
                  aria-hidden="true"
                />
                <CardTitle>Preguntas frecuentes</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {QUICK_TOPICS.map((topic) => (
                <div
                  key={topic.title}
                  className="border-b border-line pb-3 last:border-none last:pb-0"
                >
                  <p className="text-sm font-semibold text-ink">
                    {topic.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    {topic.detail}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </aside>
      </div>
    </section>
  )
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  Clock3,
  Eye,
  Inbox,
  Mail,
  MessageSquare,
  Search,
  Send,
  SlidersHorizontal,
  UserRound,
  X,
} from 'lucide-react'
import { api } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import type { SolicitudSoporte } from '../../types'
import { cn } from '../../utils/cn'
import { formatOrderDate } from '../../utils/orders'
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  EmptyState,
  Field,
  Input,
  Modal,
  Select,
  Skeleton,
  Textarea,
} from '../../components/ui'
import { buttonBaseClasses, buttonVariantClasses } from '../../components/ui/buttonStyles'

type SupportStatus = SolicitudSoporte['estado']

const EMPTY_FILTERS = {
  busqueda: '',
  estado: '',
}

const STATUS_META: Record<
  SupportStatus,
  { label: string; variant: 'warning' | 'primary' | 'success' | 'neutral' }
> = {
  nuevo: { label: 'Nuevo', variant: 'warning' },
  en_revision: { label: 'En revisión', variant: 'primary' },
  respondido: { label: 'Respondido', variant: 'success' },
  cerrado: { label: 'Cerrado', variant: 'neutral' },
}

const RESPONSE_STATES: Array<{ value: SupportStatus; label: string }> = [
  { value: 'en_revision', label: 'En revisión' },
  { value: 'respondido', label: 'Respondido' },
  { value: 'cerrado', label: 'Cerrado' },
]

function readApiError(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (
      error as {
        response?: { data?: { error?: string; message?: string } }
      }
    ).response
    const message = response?.data?.error ?? response?.data?.message
    if (message) return message
  }

  return fallback
}

function requestCode(request: SolicitudSoporte): string {
  return `SUP-${String(request.id_solicitud).padStart(5, '0')}`
}

export default function AdminSupport() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS })
  const [selected, setSelected] = useState<SolicitudSoporte | null>(null)
  const [respuesta, setRespuesta] = useState('')
  const [estado, setEstado] = useState<SupportStatus>('respondido')
  const [error, setError] = useState('')

  const supportQuery = useQuery({
    queryKey: ['admin-support'],
    queryFn: async () => {
      const res = await api.get<SolicitudSoporte[]>('/admin/support')
      return res.data
    },
  })

  useEffect(() => {
    if (!selected) return
    setRespuesta('')
    setError('')
    setEstado(
      selected.estado === 'nuevo' || selected.estado === 'en_revision'
        ? 'respondido'
        : selected.estado,
    )
  }, [selected?.id_solicitud])

  const respond = useMutation({
    mutationFn: async () => {
      if (!selected) return
      await api.patch(`/admin/support/${selected.id_solicitud}`, {
        respuesta: respuesta.trim(),
        estado,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-support'] })
      queryClient.invalidateQueries({ queryKey: ['account-support'] })
      toast.success(
        'Respuesta registrada',
        'La solicitud de soporte se actualizó correctamente.',
      )
      setSelected(null)
    },
    onError: (err: unknown) => {
      setError(
        readApiError(err, 'No se pudo registrar la respuesta de soporte'),
      )
    },
  })

  const requests = supportQuery.data ?? []
  const term = filters.busqueda.trim().toLowerCase()

  const filteredRequests = requests.filter((request) => {
    const matchesSearch =
      !term ||
      request.asunto.toLowerCase().includes(term) ||
      request.nombre_contacto.toLowerCase().includes(term) ||
      request.correo_contacto.toLowerCase().includes(term) ||
      request.mensaje.toLowerCase().includes(term) ||
      requestCode(request).toLowerCase().includes(term) ||
      (request.id_venta ? String(request.id_venta).includes(term) : false)
    const matchesStatus = !filters.estado || request.estado === filters.estado

    return matchesSearch && matchesStatus
  })

  const hasFilters =
    Boolean(filters.busqueda.trim()) || Boolean(filters.estado)

  const newCount = requests.filter(
    (request) => request.estado === 'nuevo',
  ).length
  const reviewCount = requests.filter(
    (request) => request.estado === 'en_revision',
  ).length
  const answeredCount = requests.filter(
    (request) => request.estado === 'respondido',
  ).length

  const summary = [
    {
      label: 'Solicitudes',
      value: String(requests.length),
      icon: Inbox,
      tone: 'text-primary bg-primary/10',
    },
    {
      label: 'Nuevas',
      value: String(newCount),
      icon: Clock3,
      tone: 'text-warning bg-warning/10',
    },
    {
      label: 'En revisión',
      value: String(reviewCount),
      icon: MessageSquare,
      tone: 'text-olive bg-olive/10',
    },
    {
      label: 'Respondidas',
      value: String(answeredCount),
      icon: CheckCircle2,
      tone: 'text-success bg-success/10',
    },
  ]

  return (
    <section className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Administración', to: '/admin' },
          { label: 'Soporte' },
        ]}
      />

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
          Atención al cliente
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
          Bandeja de soporte
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-muted">
          Revisa las solicitudes de los clientes, consulta su detalle y
          registra la respuesta del equipo.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {summary.map((item) => {
          const Icon = item.icon
          return (
            <Card
              key={item.label}
              padding="sm"
              className="flex items-center gap-3"
            >
              <span
                className={cn(
                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
                  item.tone,
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs text-ink-muted">{item.label}</p>
                <p className="font-display text-xl font-bold text-ink">
                  {item.value}
                </p>
              </div>
            </Card>
          )
        })}
      </div>

      <Card>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal
              className="h-4 w-4 text-ink-muted"
              aria-hidden="true"
            />
            <p className="text-sm font-semibold text-ink">Filtros</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              type="search"
              value={filters.busqueda}
              onChange={(event) =>
                setFilters({ ...filters, busqueda: event.target.value })
              }
              placeholder="Asunto, contacto, pedido o mensaje"
              aria-label="Buscar solicitudes de soporte"
              leftSlot={<Search className="h-4 w-4" aria-hidden="true" />}
            />

            <Select
              value={filters.estado}
              onChange={(event) =>
                setFilters({ ...filters, estado: event.target.value })
              }
              aria-label="Filtrar por estado de soporte"
            >
              <option value="">Todos los estados</option>
              {(Object.keys(STATUS_META) as SupportStatus[]).map((status) => (
                <option key={status} value={status}>
                  {STATUS_META[status].label}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <p className="text-xs text-ink-muted" aria-live="polite">
              Mostrando {filteredRequests.length} de {requests.length}{' '}
              solicitudes
            </p>
            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setFilters({ ...EMPTY_FILTERS })}
                leftIcon={<X className="h-4 w-4" aria-hidden="true" />}
              >
                Limpiar filtros
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {supportQuery.isError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
          <span>No se pudieron cargar las solicitudes de soporte.</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => supportQuery.refetch()}
          >
            Reintentar
          </Button>
        </div>
      )}

      {supportQuery.isLoading ? (
        <Card padding="none" className="overflow-hidden">
          <div className="space-y-3 p-4" aria-hidden="true">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-14 rounded-control" />
            ))}
          </div>
        </Card>
      ) : filteredRequests.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-6 w-6" aria-hidden="true" />}
          title={
            hasFilters
              ? 'Sin coincidencias'
              : 'La bandeja de soporte está vacía'
          }
          description={
            hasFilters
              ? 'Ajusta los filtros o limpia la búsqueda para ver más solicitudes.'
              : 'Las solicitudes enviadas por los clientes aparecerán aquí.'
          }
          action={
            hasFilters ? (
              <Button
                variant="secondary"
                onClick={() => setFilters({ ...EMPTY_FILTERS })}
              >
                Limpiar filtros
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[64rem] text-left text-sm">
              <thead className="border-b border-line bg-sand/60 text-xs uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Solicitud</th>
                  <th className="px-4 py-3 font-semibold">Contacto</th>
                  <th className="px-4 py-3 font-semibold">Pedido</th>
                  <th className="px-4 py-3 font-semibold">Estado</th>
                  <th className="px-4 py-3 font-semibold">Recibida</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredRequests.map((request) => {
                  const meta = STATUS_META[request.estado]
                  const created = formatOrderDate(request.fecha_creacion)

                  return (
                    <tr
                      key={request.id_solicitud}
                      className="transition-colors hover:bg-sand/30"
                    >
                      <td className="max-w-[22rem] px-4 py-3">
                        <p className="font-semibold text-ink">
                          {request.asunto}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-ink-muted">
                          {requestCode(request)} · {request.mensaje}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="flex items-center gap-1.5 font-medium text-ink">
                          <UserRound
                            className="h-3.5 w-3.5 text-ink-muted"
                            aria-hidden="true"
                          />
                          {request.nombre_contacto}
                        </p>
                        <a
                          href={`mailto:${request.correo_contacto}`}
                          className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-muted underline-offset-4 hover:text-primary hover:underline"
                        >
                          <Mail className="h-3 w-3" aria-hidden="true" />
                          {request.correo_contacto}
                        </a>
                      </td>
                      <td className="px-4 py-3">
                        {request.id_venta ? (
                          <Link
                            to={`/admin/orders/${request.id_venta}`}
                            className="font-medium text-ink underline-offset-4 hover:text-primary hover:underline"
                          >
                            #{request.id_venta}
                          </Link>
                        ) : (
                          <span className="text-xs text-ink-muted">
                            Sin pedido
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={meta.variant} size="sm">
                          {meta.label}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-ink">{created.date}</p>
                        <p className="text-xs text-ink-muted">{created.time}</p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setSelected(request)}
                            leftIcon={
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            }
                          >
                            Ver detalle
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={selected !== null}
        onClose={() => {
          if (!respond.isPending) setSelected(null)
        }}
        title="Detalle de la solicitud"
        description={
          selected ? `${requestCode(selected)} · ${selected.asunto}` : undefined
        }
        size="lg"
        footer={
          selected ? (
            <>
              <Button
                variant="secondary"
                onClick={() => setSelected(null)}
                disabled={respond.isPending}
              >
                Cerrar
              </Button>
              <Button
                type="submit"
                form="support-response-form"
                loading={respond.isPending}
                disabled={respuesta.trim().length < 5}
                leftIcon={<Send className="h-4 w-4" aria-hidden="true" />}
              >
                Guardar respuesta
              </Button>
            </>
          ) : undefined
        }
      >
        {selected && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <Badge variant={STATUS_META[selected.estado].variant} size="sm">
                  {STATUS_META[selected.estado].label}
                </Badge>
                <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-ink">
                  <UserRound
                    className="h-4 w-4 text-ink-muted"
                    aria-hidden="true"
                  />
                  {selected.nombre_contacto}
                </p>
                <a
                  href={`mailto:${selected.correo_contacto}`}
                  className="flex items-center gap-1.5 text-sm text-ink-muted underline-offset-4 hover:text-primary hover:underline"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  {selected.correo_contacto}
                </a>
              </div>

              <div className="text-right text-xs text-ink-muted">
                <p>Recibida el {formatOrderDate(selected.fecha_creacion).full}</p>
                {selected.fecha_respuesta && (
                  <p className="mt-1">
                    Respondida el{' '}
                    {formatOrderDate(selected.fecha_respuesta).full}
                  </p>
                )}
                {selected.id_venta && (
                  <Link
                    to={`/admin/orders/${selected.id_venta}`}
                    className={cn(
                      buttonBaseClasses,
                      buttonVariantClasses.ghost,
                      'mt-2 h-8 px-2.5 text-xs',
                    )}
                  >
                    Ver pedido #{selected.id_venta}
                  </Link>
                )}
              </div>
            </div>

            <div className="rounded-control border border-line bg-sand/40 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Mensaje del cliente
              </p>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink">
                {selected.mensaje}
              </p>
            </div>

            {selected.respuesta && (
              <div className="rounded-control border border-success/30 bg-success/10 px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-success">
                  Respuesta registrada
                </p>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink">
                  {selected.respuesta}
                </p>
              </div>
            )}

            <form
              id="support-response-form"
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault()
                setError('')
                respond.mutate()
              }}
            >
              <Field
                label="Respuesta"
                htmlFor="support-reply"
                required
                hint="Mínimo 5 caracteres. La respuesta queda registrada en la solicitud."
              >
                <Textarea
                  id="support-reply"
                  value={respuesta}
                  onChange={(event) => setRespuesta(event.target.value)}
                  rows={4}
                  placeholder="Escribe la respuesta para el cliente"
                  required
                  minLength={5}
                />
              </Field>

              <Field label="Estado de la solicitud" htmlFor="support-status">
                <Select
                  id="support-status"
                  value={estado}
                  onChange={(event) =>
                    setEstado(event.target.value as SupportStatus)
                  }
                >
                  {RESPONSE_STATES.map((state) => (
                    <option key={state.value} value={state.value}>
                      {state.label}
                    </option>
                  ))}
                </Select>
              </Field>

              {error && (
                <p
                  role="alert"
                  className="rounded-control border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
                >
                  {error}
                </p>
              )}
            </form>
          </div>
        )}
      </Modal>
    </section>
  )
}

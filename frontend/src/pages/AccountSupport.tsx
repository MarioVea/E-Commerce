import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  LifeBuoy,
  MessageSquarePlus,
  MessageSquareText,
  Package,
} from 'lucide-react'
import { api } from '../services/api'
import type { SupportRequest } from '../types'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Skeleton,
  Tabs,
  type TabItem,
} from '../components/ui'
import { cn } from '../utils/cn'
import { buttonBaseClasses, buttonVariantClasses } from '../components/ui/buttonStyles'
import { formatOrderDate, formatOrderNumber } from '../utils/orders'
import { getSupportStatus } from '../utils/support'

type SupportFilter = 'todas' | 'abiertas' | 'respondido' | 'cerrado'

function SupportHistorySkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      {Array.from({ length: 3 }, (_, index) => (
        <Card key={index} padding="none" className="overflow-hidden">
          <div className="flex items-center justify-between gap-4 border-b border-line bg-sand/30 px-5 py-4">
            <div className="flex items-center gap-3">
              <Skeleton variant="circle" className="h-11 w-11" />
              <div className="space-y-2">
                <Skeleton variant="text" className="h-3 w-24" />
                <Skeleton variant="text" className="h-5 w-48" />
              </div>
            </div>
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>
          <div className="space-y-4 p-5">
            <Skeleton variant="text" className="w-2/3" />
            <Skeleton className="h-20 w-full rounded-control" />
            <Skeleton className="h-16 w-full rounded-control" />
          </div>
        </Card>
      ))}
    </div>
  )
}

export default function AccountSupport() {
  const [filter, setFilter] = useState<SupportFilter>('todas')

  const supportQuery = useQuery({
    queryKey: ['support-requests'],
    queryFn: async () => {
      const response = await api.get<SupportRequest[]>('/account/support')
      return response.data
    },
  })

  const requests = supportQuery.data ?? []

  const counts = useMemo(() => {
    let abiertas = 0
    let respondido = 0
    let cerrado = 0

    for (const item of requests) {
      if (item.estado === 'nuevo' || item.estado === 'en_revision') {
        abiertas += 1
      } else if (item.estado === 'respondido') {
        respondido += 1
      } else if (item.estado === 'cerrado') {
        cerrado += 1
      }
    }

    return {
      todas: requests.length,
      abiertas,
      respondido,
      cerrado,
    }
  }, [requests])

  const tabs: TabItem[] = [
    { id: 'todas', label: 'Todas', count: counts.todas },
    { id: 'abiertas', label: 'En seguimiento', count: counts.abiertas },
    { id: 'respondido', label: 'Respondidas', count: counts.respondido },
    { id: 'cerrado', label: 'Cerradas', count: counts.cerrado },
  ]

  const filteredRequests = useMemo(() => {
    if (filter === 'todas') return requests
    if (filter === 'abiertas') {
      return requests.filter(
        (item) => item.estado === 'nuevo' || item.estado === 'en_revision',
      )
    }
    return requests.filter((item) => item.estado === filter)
  }, [requests, filter])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">
            Mis solicitudes de soporte
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">
            Consulta el estado de tus mensajes y las respuestas de nuestro
            equipo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {requests.length > 0 && (
            <p className="text-sm text-ink-muted">
              {requests.length === 1
                ? '1 solicitud registrada'
                : `${requests.length} solicitudes registradas`}
            </p>
          )}
          <Link
            to="/support"
            className={cn(
              buttonBaseClasses,
              buttonVariantClasses.primary,
              'h-9 px-3.5 text-sm',
            )}
          >
            <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
            Nueva consulta
          </Link>
        </div>
      </div>

      {supportQuery.isLoading && <SupportHistorySkeleton />}

      {supportQuery.isError && (
        <ErrorState
          title="No pudimos cargar tus solicitudes"
          description="Revisa tu conexión y vuelve a intentarlo."
          onRetry={() => supportQuery.refetch()}
        />
      )}

      {!supportQuery.isLoading &&
        !supportQuery.isError &&
        requests.length === 0 && (
          <EmptyState
            icon={<LifeBuoy className="h-6 w-6" aria-hidden="true" />}
            title="Aún no tienes solicitudes de soporte"
            description="Si tienes dudas sobre tallas, envíos o algún pedido, escríbenos y aquí podrás ver el seguimiento y nuestras respuestas."
            action={
              <Link
                to="/support"
                className={cn(
                  buttonBaseClasses,
                  buttonVariantClasses.primary,
                  'h-10 px-4 text-sm',
                )}
              >
                Contactar a soporte
              </Link>
            }
          />
        )}

      {!supportQuery.isLoading &&
        !supportQuery.isError &&
        requests.length > 0 && (
          <>
            <Tabs
              items={tabs}
              value={filter}
              onChange={(next) => setFilter(next as SupportFilter)}
            />

            {filteredRequests.length === 0 ? (
              <EmptyState
                icon={<LifeBuoy className="h-6 w-6" aria-hidden="true" />}
                title="No hay solicitudes en esta categoría"
                description="Prueba seleccionando otro filtro para revisar el resto de tus consultas."
                action={
                  <Button
                    variant="secondary"
                    onClick={() => setFilter('todas')}
                  >
                    Ver todas las solicitudes
                  </Button>
                }
              />
            ) : (
              <div className="space-y-4">
                {filteredRequests.map((item) => {
                  const status = getSupportStatus(item.estado)
                  const createdAt = formatOrderDate(item.fecha_creacion)
                  const answeredAt = item.fecha_respuesta
                    ? formatOrderDate(item.fecha_respuesta)
                    : null

                  return (
                    <Card
                      key={item.id_solicitud}
                      padding="none"
                      className="overflow-hidden"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line bg-sand/30 px-5 py-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <LifeBuoy className="h-5 w-5" aria-hidden="true" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
                              Solicitud #{item.id_solicitud}
                            </p>
                            <h3 className="truncate font-display text-lg font-bold text-ink">
                              {item.asunto}
                            </h3>
                            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-ink-muted">
                              <CalendarDays
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Enviada el {createdAt.date}</span>
                              {createdAt.time && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{createdAt.time}</span>
                                </>
                              )}
                            </p>
                          </div>
                        </div>

                        <Badge variant={status.variant} size="md">
                          {status.label}
                        </Badge>
                      </div>

                      <div className="space-y-4 px-5 py-4">
                        <p className="text-sm leading-relaxed text-ink-muted">
                          {status.description}
                        </p>

                        <div className="rounded-control border border-line bg-sand/25 px-4 py-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                              <MessageSquareText
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Tu mensaje
                            </span>
                            <span className="text-xs text-ink-muted">
                              {item.correo_contacto}
                            </span>
                          </div>
                          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink">
                            {item.mensaje}
                          </p>
                        </div>

                        {item.respuesta ? (
                          <div className="rounded-control border border-success/30 bg-success/5 px-4 py-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-success">
                                <CheckCircle2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                Respuesta del equipo
                              </span>
                              {answeredAt && (
                                <span className="text-xs text-ink-muted">
                                  {answeredAt.date}
                                  {answeredAt.time
                                    ? ` · ${answeredAt.time}`
                                    : ''}
                                </span>
                              )}
                            </div>
                            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink">
                              {item.respuesta}
                            </p>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 rounded-control border border-dashed border-line px-4 py-3 text-xs text-ink-muted">
                            <Clock
                              className="h-4 w-4 shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              Aún no hay una respuesta publicada. Te notificaremos
                              a {item.correo_contacto} en cuanto atendamos tu
                              caso.
                            </span>
                          </div>
                        )}
                      </div>

                      {item.id_venta && (
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-sand/20 px-5 py-3">
                          <span className="text-xs font-medium text-ink-muted">
                            Relacionada con el pedido{' '}
                            <span className="font-semibold text-ink">
                              {formatOrderNumber({ id_venta: item.id_venta })}
                            </span>
                          </span>
                          <Link
                            to={`/account/orders/${item.id_venta}`}
                            className={cn(
                              buttonBaseClasses,
                              buttonVariantClasses.secondary,
                              'h-9 px-3 text-sm',
                            )}
                          >
                            <Package className="h-4 w-4" aria-hidden="true" />
                            Ver pedido
                            <ChevronRight
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                          </Link>
                        </div>
                      )}
                    </Card>
                  )
                })}
              </div>
            )}
          </>
        )}
    </div>
  )
}

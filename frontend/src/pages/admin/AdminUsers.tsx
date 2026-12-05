import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import {
  CalendarDays,
  Link2,
  Mail,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  UserRound,
  Users,
  X,
} from 'lucide-react'
import { api } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import type { EstadoUsuario, TipoUsuario } from '../../types'
import { cn } from '../../utils/cn'
import { formatOrderDate } from '../../utils/orders'
import {
  Avatar,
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
} from '../../components/ui'

interface AdminUser {
  id_usuario: number
  nombre: string
  primer_apellido: string
  segundo_apellido: string | null
  fecha_nacimiento: string | null
  fecha_creacion: string
  id_tipo_usuario?: number
  id_estado?: number
  tipo_usuario?: number
  auth_id: string | null
  email: string | null
  tipo_usuario_rel?: { id_tipo_usuario: number; nombre_tipo_usuario: string }
  estado_usuario?: { id_estado_usuario: number; nombre_estado_usuario: string }
}

const EMPTY_FORM = {
  nombre: '',
  primerApellido: '',
  segundoApellido: '',
  fechaNacimiento: '',
  email: '',
  password: '',
  idTipoUsuario: '',
  idEstadoUsuario: '',
}

const EMPTY_FILTERS = {
  busqueda: '',
  tipo: '',
  estado: '',
}

function userFullName(user: AdminUser): string {
  return [user.nombre, user.primer_apellido, user.segundo_apellido]
    .filter(Boolean)
    .join(' ')
}

function isAdminRole(roleName?: string | null): boolean {
  return Boolean(roleName && /admin/i.test(roleName))
}

function isActiveUser(user: AdminUser): boolean {
  return (
    user.estado_usuario?.nombre_estado_usuario.trim().toLowerCase() === 'activo'
  )
}

export default function AdminUsers() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS })
  const [editing, setEditing] = useState<AdminUser | null>(null)
  const [error, setError] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)

  const usersQuery = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const res = await api.get<AdminUser[]>('/admin/users')
      return res.data
    },
  })

  const tiposQuery = useQuery({
    queryKey: ['catalogs', 'tipos-usuario'],
    queryFn: async () => {
      const res = await api.get<TipoUsuario[]>('/admin/catalogs/tipos-usuario')
      return res.data
    },
  })

  const estadosQuery = useQuery({
    queryKey: ['catalogs', 'estados-usuario'],
    queryFn: async () => {
      const res = await api.get<EstadoUsuario[]>(
        '/admin/catalogs/estados-usuario',
      )
      return res.data
    },
  })

  useEffect(() => {
    setForm((current) => {
      const next = { ...current }
      if (!next.idTipoUsuario && tiposQuery.data?.[0]) {
        next.idTipoUsuario = String(tiposQuery.data[0].id_tipo_usuario)
      }
      if (!next.idEstadoUsuario && estadosQuery.data?.[0]) {
        next.idEstadoUsuario = String(estadosQuery.data[0].id_estado_usuario)
      }
      return next
    })
  }, [tiposQuery.data, estadosQuery.data])

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ['admin-users'] })
    queryClient.invalidateQueries({ queryKey: ['admin-customers'] })
    queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
  }

  function closeModal() {
    setEditing(null)
    setError('')
    setIsModalOpen(false)
    setForm({ ...EMPTY_FORM })
  }

  function openCreate() {
    setEditing(null)
    setError('')
    setIsModalOpen(true)
    setForm({
      ...EMPTY_FORM,
      idTipoUsuario: tiposQuery.data?.[0]
        ? String(tiposQuery.data[0].id_tipo_usuario)
        : '',
      idEstadoUsuario: estadosQuery.data?.[0]
        ? String(estadosQuery.data[0].id_estado_usuario)
        : '',
    })
  }

  function startEdit(user: AdminUser) {
    setEditing(user)
    setError('')
    setIsModalOpen(true)
    setForm({
      nombre: user.nombre,
      primerApellido: user.primer_apellido,
      segundoApellido: user.segundo_apellido ?? '',
      fechaNacimiento: user.fecha_nacimiento?.slice(0, 10) ?? '',
      email: user.email ?? '',
      password: '',
      idTipoUsuario: String(
        user.tipo_usuario_rel?.id_tipo_usuario ??
          user.id_tipo_usuario ??
          user.tipo_usuario ??
          '',
      ),
      idEstadoUsuario: String(
        user.estado_usuario?.id_estado_usuario ?? user.id_estado ?? '',
      ),
    })
  }

  function buildPayload() {
    return {
      nombre: form.nombre,
      primerApellido: form.primerApellido,
      segundoApellido: form.segundoApellido,
      fechaNacimiento: form.fechaNacimiento,
      email: form.email || undefined,
      password: form.password || undefined,
      idTipoUsuario: Number(form.idTipoUsuario),
      idEstadoUsuario: Number(form.idEstadoUsuario),
    }
  }

  const createUser = useMutation({
    mutationFn: async () => {
      await api.post('/admin/users', buildPayload())
    },
    onSuccess: () => {
      closeModal()
      invalidate()
      toast.success(
        'Usuario creado',
        'El nuevo usuario se registró correctamente.',
      )
    },
    onError: (err: unknown) => {
      setError(readApiError(err, 'No se pudo crear el usuario'))
    },
  })

  const updateUser = useMutation({
    mutationFn: async () => {
      if (!editing) return
      await api.put(`/admin/users/${editing.id_usuario}`, buildPayload())
    },
    onSuccess: () => {
      closeModal()
      invalidate()
      toast.success(
        'Usuario actualizado',
        'Los cambios se guardaron correctamente.',
      )
    },
    onError: (err: unknown) => {
      setError(readApiError(err, 'No se pudo actualizar el usuario'))
    },
  })

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError('')
    if (editing) {
      updateUser.mutate()
    } else {
      createUser.mutate()
    }
  }

  const users = usersQuery.data ?? []
  const term = filters.busqueda.trim().toLowerCase()

  const filteredUsers = users.filter((user) => {
    const roleName = user.tipo_usuario_rel?.nombre_tipo_usuario ?? ''
    const statusName = user.estado_usuario?.nombre_estado_usuario ?? ''
    const matchesSearch =
      !term ||
      userFullName(user).toLowerCase().includes(term) ||
      (user.email ?? '').toLowerCase().includes(term)
    const matchesType = !filters.tipo || roleName === filters.tipo
    const matchesStatus = !filters.estado || statusName === filters.estado

    return matchesSearch && matchesType && matchesStatus
  })

  const hasFilters =
    Boolean(filters.busqueda.trim()) ||
    Boolean(filters.tipo) ||
    Boolean(filters.estado)

  const admins = users.filter((user) =>
    isAdminRole(user.tipo_usuario_rel?.nombre_tipo_usuario),
  ).length
  const customers = users.length - admins
  const activeUsers = users.filter(isActiveUser).length

  const summary = [
    {
      label: 'Usuarios',
      value: String(users.length),
      icon: Users,
      tone: 'text-primary bg-primary/10',
    },
    {
      label: 'Administradores',
      value: String(admins),
      icon: ShieldCheck,
      tone: 'text-olive bg-olive/10',
    },
    {
      label: 'Clientes',
      value: String(customers),
      icon: UserRound,
      tone: 'text-primary bg-primary/10',
    },
    {
      label: 'Cuentas activas',
      value: String(activeUsers),
      icon: UserCheck,
      tone: 'text-success bg-success/10',
    },
  ]

  const isSaving = createUser.isPending || updateUser.isPending

  return (
    <section className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Administración', to: '/admin' },
          { label: 'Usuarios y roles' },
        ]}
      />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
            Configuración
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
            Usuarios y roles
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-muted">
            Administra las cuentas del sistema y el rol de cada usuario bajo el
            modelo actual de cliente y administrador.
          </p>
        </div>

        <Button
          onClick={openCreate}
          leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
        >
          Nuevo usuario
        </Button>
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

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <Input
              type="search"
              value={filters.busqueda}
              onChange={(event) =>
                setFilters({ ...filters, busqueda: event.target.value })
              }
              placeholder="Nombre o correo"
              aria-label="Buscar usuarios"
              leftSlot={<Search className="h-4 w-4" aria-hidden="true" />}
            />

            <Select
              value={filters.tipo}
              onChange={(event) =>
                setFilters({ ...filters, tipo: event.target.value })
              }
              aria-label="Filtrar por rol"
            >
              <option value="">Todos los roles</option>
              {(tiposQuery.data ?? []).map((tipo) => (
                <option
                  key={tipo.id_tipo_usuario}
                  value={tipo.nombre_tipo_usuario}
                >
                  {tipo.nombre_tipo_usuario}
                </option>
              ))}
            </Select>

            <Select
              value={filters.estado}
              onChange={(event) =>
                setFilters({ ...filters, estado: event.target.value })
              }
              aria-label="Filtrar por estado de la cuenta"
            >
              <option value="">Todos los estados</option>
              {(estadosQuery.data ?? []).map((estado) => (
                <option
                  key={estado.id_estado_usuario}
                  value={estado.nombre_estado_usuario}
                >
                  {estado.nombre_estado_usuario}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <p className="text-xs text-ink-muted" aria-live="polite">
              Mostrando {filteredUsers.length} de {users.length} usuarios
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

      {usersQuery.isError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
          <span>No se pudieron cargar los usuarios.</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => usersQuery.refetch()}
          >
            Reintentar
          </Button>
        </div>
      )}

      {usersQuery.isLoading ? (
        <Card padding="none" className="overflow-hidden">
          <div className="space-y-3 p-4" aria-hidden="true">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-14 rounded-control" />
            ))}
          </div>
        </Card>
      ) : filteredUsers.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" aria-hidden="true" />}
          title={
            hasFilters ? 'Sin coincidencias' : 'Aún no hay usuarios registrados'
          }
          description={
            hasFilters
              ? 'Ajusta los filtros o limpia la búsqueda para ver más usuarios.'
              : 'Crea el primer usuario para comenzar a administrar los accesos.'
          }
          action={
            hasFilters ? (
              <Button
                variant="secondary"
                onClick={() => setFilters({ ...EMPTY_FILTERS })}
              >
                Limpiar filtros
              </Button>
            ) : (
              <Button
                onClick={openCreate}
                leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              >
                Nuevo usuario
              </Button>
            )
          }
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[64rem] text-left text-sm">
              <thead className="border-b border-line bg-sand/60 text-xs uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Usuario</th>
                  <th className="px-4 py-3 font-semibold">Rol</th>
                  <th className="px-4 py-3 font-semibold">Estado</th>
                  <th className="px-4 py-3 font-semibold">Cuenta vinculada</th>
                  <th className="px-4 py-3 font-semibold">Registro</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredUsers.map((user) => {
                  const name = userFullName(user)
                  const roleName =
                    user.tipo_usuario_rel?.nombre_tipo_usuario ?? 'Sin rol'
                  const admin = isAdminRole(roleName)
                  const active = isActiveUser(user)
                  const createdAt = formatOrderDate(user.fecha_creacion)

                  return (
                    <tr
                      key={user.id_usuario}
                      className="transition-colors hover:bg-sand/30"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={name} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink">
                              {name}
                            </p>
                            <p className="flex items-center gap-1 truncate text-xs text-ink-muted">
                              <Mail
                                className="h-3 w-3 shrink-0"
                                aria-hidden="true"
                              />
                              {user.email ?? 'Sin correo registrado'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={admin ? 'olive' : 'neutral'} size="sm">
                          {admin && (
                            <ShieldCheck
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                          )}
                          {roleName}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={active ? 'success' : 'warning'}
                          size="sm"
                        >
                          {user.estado_usuario?.nombre_estado_usuario ??
                            'Sin estado'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 text-xs',
                            user.auth_id
                              ? 'text-success'
                              : 'text-ink-muted',
                          )}
                        >
                          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {user.auth_id ? 'Vinculada' : 'Sin vincular'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-ink">
                          <CalendarDays
                            className="h-3.5 w-3.5 text-ink-muted"
                            aria-hidden="true"
                          />
                          {createdAt.date}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => startEdit(user)}
                            leftIcon={
                              <Pencil
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                            }
                          >
                            Editar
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
        open={isModalOpen}
        onClose={() => {
          if (!isSaving) closeModal()
        }}
        title={editing ? 'Editar usuario' : 'Nuevo usuario'}
        description={
          editing
            ? `Actualiza los datos y el rol de ${userFullName(editing)}.`
            : 'Crea una cuenta y asígnala a un rol del sistema.'
        }
        size="lg"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={closeModal}
              disabled={isSaving}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="admin-user-form"
              loading={isSaving}
            >
              {editing ? 'Guardar cambios' : 'Crear usuario'}
            </Button>
          </>
        }
      >
        <form
          id="admin-user-form"
          className="space-y-4"
          onSubmit={handleSubmit}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre(s)" htmlFor="user-name" required>
              <Input
                id="user-name"
                value={form.nombre}
                onChange={(event) =>
                  setForm({ ...form, nombre: event.target.value })
                }
                required
              />
            </Field>

            <Field label="Primer apellido" htmlFor="user-first-surname" required>
              <Input
                id="user-first-surname"
                value={form.primerApellido}
                onChange={(event) =>
                  setForm({ ...form, primerApellido: event.target.value })
                }
                required
              />
            </Field>

            <Field label="Segundo apellido" htmlFor="user-second-surname">
              <Input
                id="user-second-surname"
                value={form.segundoApellido}
                onChange={(event) =>
                  setForm({ ...form, segundoApellido: event.target.value })
                }
              />
            </Field>

            <Field label="Fecha de nacimiento" htmlFor="user-birthdate">
              <Input
                id="user-birthdate"
                type="date"
                value={form.fechaNacimiento}
                onChange={(event) =>
                  setForm({ ...form, fechaNacimiento: event.target.value })
                }
              />
            </Field>

            <Field label="Correo electrónico" htmlFor="user-email" required>
              <Input
                id="user-email"
                type="email"
                value={form.email}
                onChange={(event) =>
                  setForm({ ...form, email: event.target.value })
                }
                placeholder="correo@ejemplo.com"
                required
              />
            </Field>

            <Field
              label="Contraseña"
              htmlFor="user-password"
              required={!editing}
              hint={
                editing
                  ? 'Déjala en blanco para conservar la actual.'
                  : 'Mínimo 6 caracteres.'
              }
            >
              <Input
                id="user-password"
                type="password"
                value={form.password}
                onChange={(event) =>
                  setForm({ ...form, password: event.target.value })
                }
                placeholder={editing ? 'Sin cambios' : ''}
                required={!editing}
                minLength={6}
              />
            </Field>

            <Field label="Rol" htmlFor="user-role" required>
              <Select
                id="user-role"
                value={form.idTipoUsuario}
                onChange={(event) =>
                  setForm({ ...form, idTipoUsuario: event.target.value })
                }
                required
              >
                <option value="">Selecciona un rol</option>
                {(tiposQuery.data ?? []).map((tipo) => (
                  <option
                    key={tipo.id_tipo_usuario}
                    value={tipo.id_tipo_usuario}
                  >
                    {tipo.nombre_tipo_usuario}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Estado de la cuenta" htmlFor="user-status" required>
              <Select
                id="user-status"
                value={form.idEstadoUsuario}
                onChange={(event) =>
                  setForm({ ...form, idEstadoUsuario: event.target.value })
                }
                required
              >
                <option value="">Selecciona un estado</option>
                {(estadosQuery.data ?? []).map((estado) => (
                  <option
                    key={estado.id_estado_usuario}
                    value={estado.id_estado_usuario}
                  >
                    {estado.nombre_estado_usuario}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          {editing && (
            <p className="rounded-control border border-line bg-sand/40 px-3.5 py-2.5 text-xs leading-relaxed text-ink-muted">
              {editing.auth_id
                ? 'Esta cuenta ya está vinculada a un acceso. La contraseña solo cambia si escribes una nueva.'
                : 'Este perfil no tiene acceso vinculado. Ingresa correo y contraseña para crearlo.'}
            </p>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-control border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
            >
              {error}
            </p>
          )}
        </form>
      </Modal>
    </section>
  )
}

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

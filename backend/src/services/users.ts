import type { User } from '@supabase/supabase-js'
import { supabaseAdmin } from '../config/supabase'
import { ApiError, safeApiError } from '../utils/http'
import { endOfDayUtcExclusive, startOfDayUtc } from '../utils/dates'
import type { Usuario } from '../types/domain'
import type { UpdateProfileInput } from '../validators/account'
import type {
  AdminUserListFilters,
  CreateAdminUserInput,
  UpdateAdminUserInput,
} from '../validators/users'
import { lookups } from './lookups'

const USER_SELECT = `
  *,
  tipo_usuario_rel: tipo_usuario ( id_tipo_usuario, nombre_tipo_usuario ),
  estado_usuario ( id_estado_usuario, nombre_estado_usuario )
`

export interface ProfileInput {
  nombre: string
  primerApellido: string
  segundoApellido?: string | null
  fechaNacimiento?: string | null
}

export function splitFullName(fullName?: string | null): {
  nombre: string
  primerApellido: string
} {
  const parts = (fullName ?? '').trim().split(/\s+/).filter(Boolean)

  if (parts.length === 0) {
    return { nombre: 'Cliente', primerApellido: 'Sin apellido' }
  }

  if (parts.length === 1) {
    return { nombre: parts[0], primerApellido: 'Sin apellido' }
  }

  return { nombre: parts[0], primerApellido: parts.slice(1).join(' ') }
}

export function calculateAge(fechaNacimiento?: string | null): number | null {
  if (!fechaNacimiento) return null

  const birth = new Date(fechaNacimiento)
  if (Number.isNaN(birth.getTime())) return null

  const now = new Date()
  let age = now.getFullYear() - birth.getFullYear()
  const monthDiff = now.getMonth() - birth.getMonth()

  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) {
    age -= 1
  }

  return age >= 0 ? age : null
}

export async function createProfile(
  authId: string,
  input: ProfileInput,
  role: 'customer' | 'admin',
): Promise<Usuario> {
  const tipoUsuario =
    role === 'admin' ? await lookups.tipoAdministrador() : await lookups.tipoCliente()
  const estadoActivo = await lookups.estadoActivo()

  const { data, error } = await supabaseAdmin
    .from('usuario')
    .insert({
      auth_id: authId,
      tipo_usuario: tipoUsuario,
      nombre: input.nombre,
      primer_apellido: input.primerApellido,
      segundo_apellido: input.segundoApellido ?? null,
      fecha_nacimiento: input.fechaNacimiento ?? null,
      edad: calculateAge(input.fechaNacimiento),
      id_estado: estadoActivo,
    })
    .select('*')
    .single()

  if (error) {
    throw safeApiError(
      'users.createProfile',
      error,
      400,
      'No se pudo crear el perfil del usuario',
    )
  }

  return data as Usuario
}

export async function updateProfileByAuthId(
  authId: string,
  input: UpdateProfileInput,
): Promise<Usuario> {
  const { data, error } = await supabaseAdmin
    .from('usuario')
    .update({
      nombre: input.nombre,
      primer_apellido: input.primerApellido,
      segundo_apellido: input.segundoApellido ?? null,
      fecha_nacimiento: input.fechaNacimiento ?? null,
      edad: calculateAge(input.fechaNacimiento),
    })
    .eq('auth_id', authId)
    .select(USER_SELECT)
    .single()

  if (error) {
    if (error.code === 'PGRST116') {
      throw new ApiError(404, 'Perfil no encontrado')
    }

    throw new ApiError(400, 'No se pudo actualizar el perfil. Inténtalo de nuevo')
  }

  return data as Usuario
}

export async function getProfileByAuthId(authId: string): Promise<Usuario | null> {
  const { data, error } = await supabaseAdmin
    .from('usuario')
    .select(
      `
      *,
      tipo_usuario_rel: tipo_usuario ( id_tipo_usuario, nombre_tipo_usuario ),
      estado_usuario ( id_estado_usuario, nombre_estado_usuario )
    `,
    )
    .eq('auth_id', authId)
    .maybeSingle()

  if (error) {
    throw safeApiError(
      'users.getProfileByAuthId',
      error,
      500,
      'No se pudo consultar el perfil del usuario',
    )
  }

  return (data as Usuario | null) ?? null
}

export async function getOrCreateProfile(user: User): Promise<Usuario> {
  const existing = await getProfileByAuthId(user.id)
  if (existing) return existing

  const { nombre, primerApellido } = splitFullName(
    (user.user_metadata?.full_name as string | undefined) ?? user.email?.split('@')[0],
  )

  return createProfile(
    user.id,
    { nombre, primerApellido },
    user.app_metadata?.role === 'admin' ? 'admin' : 'customer',
  )
}

export function profileResponse(user: User, profile: Usuario | null) {
  const role = user.app_metadata?.role === 'admin' ? 'admin' : 'customer'

  return {
    id: user.id,
    email: user.email,
    role,
    fullName: profile
      ? `${profile.nombre} ${profile.primer_apellido}`.trim()
      : ((user.user_metadata?.full_name as string | undefined) ?? ''),
    profile,
  }
}

/* ------------------------------------------------------------------ */
/* Admin user management                                               */
/* ------------------------------------------------------------------ */

export interface AdminUserResponse extends Usuario {
  email: string | null
}

async function getTipoUsuario(idTipoUsuario: number): Promise<{
  nombre: string
  role: 'customer' | 'admin'
}> {
  const { data, error } = await supabaseAdmin
    .from('tipo_usuario')
    .select('nombre_tipo_usuario')
    .eq('id_tipo_usuario', idTipoUsuario)
    .maybeSingle()

  if (error) {
    throw safeApiError(
      'users.getTipoUsuario',
      error,
      500,
      'No se pudo consultar el tipo de usuario',
    )
  }
  if (!data) throw new ApiError(400, 'El tipo de usuario seleccionado no existe')

  const nombre = data.nombre_tipo_usuario as string
  return { nombre, role: /admin/i.test(nombre) ? 'admin' : 'customer' }
}

async function getEstadoUsuario(idEstadoUsuario: number): Promise<{
  nombre: string
  activo: boolean
}> {
  const { data, error } = await supabaseAdmin
    .from('estado_usuario')
    .select('nombre_estado_usuario')
    .eq('id_estado_usuario', idEstadoUsuario)
    .maybeSingle()

  if (error) {
    throw safeApiError(
      'users.getEstadoUsuario',
      error,
      500,
      'No se pudo consultar el estado del usuario',
    )
  }
  if (!data) throw new ApiError(400, 'El estado de usuario seleccionado no existe')

  const nombre = data.nombre_estado_usuario as string
  return { nombre, activo: nombre.trim().toLowerCase() === 'activo' }
}

function fullName(nombre: string, primerApellido: string): string {
  return `${nombre} ${primerApellido}`.trim()
}

/** Bans the auth account when the profile state is not "Activo". */
function createBanDuration(activo: boolean): string | undefined {
  return activo ? undefined : '876000h'
}

function updateBanDuration(activo: boolean): string {
  return activo ? 'none' : '876000h'
}

async function authEmailsByAuthId(): Promise<Map<string, string>> {
  const emails = new Map<string, string>()

  for (let page = 1; ; page += 1) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({
      page,
      perPage: 1000,
    })

    if (error) {
      throw safeApiError(
        'users.authEmails',
        error,
        500,
        'No se pudieron consultar los usuarios',
      )
    }

    for (const user of data.users) {
      if (user.email) emails.set(user.id, user.email)
    }

    if (data.users.length < 1000) break
  }

  return emails
}

export async function listUsersWithEmail(): Promise<AdminUserResponse[]> {
  const { data, error } = await supabaseAdmin
    .from('usuario')
    .select(USER_SELECT)
    .order('id_usuario')

  if (error) {
    throw safeApiError(
      'users.listWithEmail',
      error,
      500,
      'No se pudieron consultar los usuarios',
    )
  }

  const emails = await authEmailsByAuthId()

  return (data ?? []).map((row) => ({
    ...(row as Usuario),
    email: row.auth_id ? emails.get(row.auth_id as string) ?? null : null,
  }))
}

export interface AdminUserSummary extends AdminUserResponse {
  rol: 'admin' | 'cliente'
  activo: boolean
}

function isAdminProfile(user: Usuario): boolean {
  const name = user.tipo_usuario_rel?.nombre_tipo_usuario ?? ''
  return /admin/i.test(name)
}

function isActiveProfile(user: Usuario): boolean {
  const name = user.estado_usuario?.nombre_estado_usuario ?? ''
  return name.trim().toLowerCase() === 'activo'
}

export async function listAdminUsers(
  filters: AdminUserListFilters = {},
): Promise<AdminUserSummary[]> {
  const users = await listUsersWithEmail()

  let result: AdminUserSummary[] = users.map((user) => ({
    ...user,
    rol: isAdminProfile(user) ? 'admin' : 'cliente',
    activo: isActiveProfile(user),
  }))

  const search = filters.q?.trim().toLowerCase()

  if (search) {
    result = result.filter((user) => {
      const name = [
        user.nombre,
        user.primer_apellido,
        user.segundo_apellido,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      return (
        name.includes(search) ||
        (user.email ?? '').toLowerCase().includes(search)
      )
    })
  }

  if (filters.idTipoUsuario) {
    result = result.filter(
      (user) => user.tipo_usuario === filters.idTipoUsuario,
    )
  }

  if (filters.idEstadoUsuario) {
    result = result.filter((user) => user.id_estado === filters.idEstadoUsuario)
  }

  return result
}

async function assertAdminSafety(
  idUsuario: number,
  willBeAdmin: boolean,
  willBeActive: boolean,
  actorId?: number,
): Promise<void> {
  if (actorId === idUsuario) {
    if (!willBeAdmin) {
      throw new ApiError(
        400,
        'No puedes quitarte el rol de administrador',
      )
    }

    if (!willBeActive) {
      throw new ApiError(400, 'No puedes desactivar tu propia cuenta')
    }
  }

  if (!actorId) return

  const users = await listUsersWithEmail()
  const target = users.find((user) => user.id_usuario === idUsuario)

  if (!target) return

  const targetIsActiveAdmin = isAdminProfile(target) && isActiveProfile(target)

  if (actorId === idUsuario || (targetIsActiveAdmin && (!willBeAdmin || !willBeActive))) {
    const otherActiveAdmins = users.filter(
      (user) =>
        user.id_usuario !== idUsuario &&
        isAdminProfile(user) &&
        isActiveProfile(user),
    )

    if (otherActiveAdmins.length === 0) {
      throw new ApiError(
        400,
        'Debe existir al menos un administrador activo',
      )
    }
  }
}

export interface CustomerSummary extends AdminUserResponse {
  total_compras: number
  total_gastado: number
  ticket_promedio: number
  ultima_compra: string | null
  compras_canceladas: number
  compras_devueltas: number
}

export interface CustomerListFilters {
  q?: string
  idEstado?: number
  soloConCompras?: boolean
  desde?: string
  hasta?: string
}

interface SaleAggregate {
  id_usuario: number
  total_venta: string | number
  fecha_creacion: string
  estado_venta?: { nombre_estado: string } | null
}

interface CustomerStats {
  total_compras: number
  total_gastado: number
  ultima_compra: string | null
  compras_canceladas: number
  compras_devueltas: number
}

function emptyStats(): CustomerStats {
  return {
    total_compras: 0,
    total_gastado: 0,
    ultima_compra: null,
    compras_canceladas: 0,
    compras_devueltas: 0,
  }
}

export async function listCustomers(
  filters: CustomerListFilters = {},
): Promise<CustomerSummary[]> {
  const [users, tipoCliente] = await Promise.all([
    listUsersWithEmail(),
    lookups.tipoCliente(),
  ])

  let customers = users.filter((user) => user.tipo_usuario === tipoCliente)

  if (filters.idEstado) {
    customers = customers.filter((user) => user.id_estado === filters.idEstado)
  }

  let salesQuery = supabaseAdmin
    .from('venta')
    .select(
      'id_usuario, total_venta, fecha_creacion, estado_venta ( nombre_estado )',
    )

  if (filters.desde) {
    salesQuery = salesQuery.gte('fecha_creacion', startOfDayUtc(filters.desde))
  }

  if (filters.hasta) {
    salesQuery = salesQuery.lt(
      'fecha_creacion',
      endOfDayUtcExclusive(filters.hasta),
    )
  }

  const { data: sales, error: salesError } = await salesQuery

  if (salesError) {
    throw new ApiError(500, 'No se pudieron consultar las compras de los clientes')
  }

  const statsByUser = new Map<number, CustomerStats>()

  for (const sale of (sales ?? []) as unknown as SaleAggregate[]) {
    const idUsuario = Number(sale.id_usuario)
    const stats = statsByUser.get(idUsuario) ?? emptyStats()
    const total = Number(sale.total_venta ?? 0)
    const state = sale.estado_venta?.nombre_estado
    const isCancelled = state === 'Cancelada'
    const isReturned = state === 'Devuelta'
    const isValid = !isCancelled && !isReturned

    if (isCancelled) stats.compras_canceladas += 1
    if (isReturned) stats.compras_devueltas += 1

    if (isValid) {
      stats.total_compras += 1
      stats.total_gastado += total

      if (!stats.ultima_compra || sale.fecha_creacion > stats.ultima_compra) {
        stats.ultima_compra = sale.fecha_creacion
      }
    }

    statsByUser.set(idUsuario, stats)
  }

  let result: CustomerSummary[] = customers.map((customer) => {
    const stats = statsByUser.get(customer.id_usuario) ?? emptyStats()
    return {
      ...customer,
      ...stats,
      ticket_promedio:
        stats.total_compras > 0
          ? Math.round((stats.total_gastado / stats.total_compras) * 100) / 100
          : 0,
    }
  })

  const search = filters.q?.trim().toLowerCase()

  if (search) {
    result = result.filter((customer) => {
      const name = [
        customer.nombre,
        customer.primer_apellido,
        customer.segundo_apellido,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      return (
        name.includes(search) ||
        (customer.email ?? '').toLowerCase().includes(search)
      )
    })
  }

  if (filters.soloConCompras) {
    result = result.filter((customer) => customer.total_compras > 0)
  }

  return result
}

export async function createAdminUser(
  input: CreateAdminUserInput,
): Promise<AdminUserResponse> {
  const tipo = await getTipoUsuario(input.idTipoUsuario)
  const estado = await getEstadoUsuario(input.idEstadoUsuario)
  const nombreCompleto = fullName(input.nombre, input.primerApellido)

  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
    app_metadata: { role: tipo.role },
    user_metadata: { full_name: nombreCompleto },
    ban_duration: createBanDuration(estado.activo),
  })

  if (error) {
    throw safeApiError(
      'users.createAdmin.auth',
      error,
      400,
      'No se pudo crear el usuario administrador. Revisa los datos',
    )
  }

  const { data: profile, error: profileError } = await supabaseAdmin
    .from('usuario')
    .insert({
      auth_id: data.user.id,
      tipo_usuario: input.idTipoUsuario,
      nombre: input.nombre,
      primer_apellido: input.primerApellido,
      segundo_apellido: input.segundoApellido ?? null,
      fecha_nacimiento: input.fechaNacimiento ?? null,
      edad: calculateAge(input.fechaNacimiento),
      id_estado: input.idEstadoUsuario,
    })
    .select(USER_SELECT)
    .single()

  if (profileError) {
    // Avoid orphan auth users if the profile could not be created.
    await supabaseAdmin.auth.admin.deleteUser(data.user.id)
    throw safeApiError(
      'users.createAdmin.profile',
      profileError,
      400,
      'No se pudo crear el perfil del administrador',
    )
  }

  return { ...(profile as Usuario), email: data.user.email ?? null }
}

export async function updateAdminUser(
  idUsuario: number,
  input: UpdateAdminUserInput,
  actorId?: number,
): Promise<AdminUserResponse> {
  const { data: existing, error: fetchError } = await supabaseAdmin
    .from('usuario')
    .select('id_usuario, auth_id')
    .eq('id_usuario', idUsuario)
    .maybeSingle()

  if (fetchError) {
    throw safeApiError(
      'users.updateAdmin.fetch',
      fetchError,
      500,
      'No se pudo consultar el usuario',
    )
  }
  if (!existing) throw new ApiError(404, 'Usuario no encontrado')

  const tipo = await getTipoUsuario(input.idTipoUsuario)
  const estado = await getEstadoUsuario(input.idEstadoUsuario)
  await assertAdminSafety(
    idUsuario,
    tipo.role === 'admin',
    estado.activo,
    actorId,
  )
  const nombreCompleto = fullName(input.nombre, input.primerApellido)
  const email = input.email?.trim() || undefined
  const password = input.password?.trim() || undefined

  let authId = (existing.auth_id as string | null) ?? null
  let resolvedEmail: string | null = null
  let previousAuth:
    | {
        email?: string
        app_metadata: Record<string, unknown>
        user_metadata: Record<string, unknown>
        ban_duration: string
      }
    | null = null
  let createdAuthId: string | null = null

  if (authId) {
    const { data: authData, error: authError } =
      await supabaseAdmin.auth.admin.getUserById(authId)

    if (authError) {
      throw safeApiError(
        'users.updateAdmin.authGet',
        authError,
        400,
        'No se pudo consultar la cuenta del usuario',
      )
    }

    const bannedUntil = authData.user.banned_until
      ? new Date(authData.user.banned_until).getTime()
      : 0

    previousAuth = {
      email: authData.user.email ?? undefined,
      app_metadata: authData.user.app_metadata ?? {},
      user_metadata: authData.user.user_metadata ?? {},
      ban_duration: bannedUntil > Date.now() ? '876000h' : 'none',
    }

    const patch: {
      email?: string
      password?: string
      app_metadata: { role: string }
      user_metadata: { full_name: string }
      ban_duration: string
    } = {
      app_metadata: { role: tipo.role },
      user_metadata: { full_name: nombreCompleto },
      ban_duration: updateBanDuration(estado.activo),
    }

    if (email && email !== authData.user.email) patch.email = email
    if (password) patch.password = password

    const { data: updated, error: updateError } =
      await supabaseAdmin.auth.admin.updateUserById(authId, patch)

    if (updateError) {
      throw safeApiError(
        'users.updateAdmin.authUpdate',
        updateError,
        400,
        'No se pudo actualizar la cuenta del usuario',
      )
    }
    resolvedEmail = updated.user.email ?? null
  } else if (email || password) {
    if (!email || !password) {
      throw new ApiError(
        400,
        'Para vincular una cuenta nueva se requieren correo y contraseña',
      )
    }

    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: { role: tipo.role },
      user_metadata: { full_name: nombreCompleto },
      ban_duration: createBanDuration(estado.activo),
    })

    if (error) {
      throw safeApiError(
        'users.updateAdmin.authCreate',
        error,
        400,
        'No se pudo crear la cuenta del usuario',
      )
    }
    authId = data.user.id
    createdAuthId = data.user.id
    resolvedEmail = data.user.email ?? null
  }

  const { data: profile, error: profileError } = await supabaseAdmin
    .from('usuario')
    .update({
      auth_id: authId,
      tipo_usuario: input.idTipoUsuario,
      nombre: input.nombre,
      primer_apellido: input.primerApellido,
      segundo_apellido: input.segundoApellido ?? null,
      fecha_nacimiento: input.fechaNacimiento ?? null,
      edad: calculateAge(input.fechaNacimiento),
      id_estado: input.idEstadoUsuario,
    })
    .eq('id_usuario', idUsuario)
    .select(USER_SELECT)
    .single()

  if (profileError) {
    // Keep Supabase Auth and the profile in sync if the profile write fails.
    if (createdAuthId) {
      const { error: rollbackError } =
        await supabaseAdmin.auth.admin.deleteUser(createdAuthId)
      if (rollbackError) {
        console.error('[users.updateAdmin.rollback.delete]', rollbackError)
      }
    } else if (previousAuth && authId) {
      const { error: rollbackError } =
        await supabaseAdmin.auth.admin.updateUserById(authId, previousAuth)
      if (rollbackError) {
        console.error('[users.updateAdmin.rollback.auth]', rollbackError)
      }
    }

    throw safeApiError(
      'users.updateAdmin.profile',
      profileError,
      400,
      'No se pudo actualizar el perfil del usuario',
    )
  }

  return { ...(profile as Usuario), email: resolvedEmail }
}

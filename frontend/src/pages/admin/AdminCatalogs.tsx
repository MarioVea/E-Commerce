import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  Palette,
  Pencil,
  Plus,
  Ruler,
  Search,
  Tag,
  Trash2,
  Truck,
  UserCheck,
  Users,
  Workflow,
} from 'lucide-react'
import { api } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import type { CatalogItem } from '../../types'
import { cn } from '../../utils/cn'
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  Checkbox,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Field,
  Input,
  Modal,
  Skeleton,
} from '../../components/ui'
import { CATALOGS, type CatalogConfig } from './catalogConfig'

const CATALOG_ICONS: Record<string, typeof Tag> = {
  'tipos-producto': Tag,
  colores: Palette,
  tallas: Ruler,
  proveedores: Truck,
  'tipos-usuario': Users,
  'estados-usuario': UserCheck,
  'estados-venta': Workflow,
}

function emptyForm(catalog: CatalogConfig): Record<string, string | boolean> {
  const values: Record<string, string | boolean> = {}
  for (const field of catalog.fields) {
    values[field.name] = field.type === 'checkbox' ? true : ''
  }
  return values
}

export default function AdminCatalogs() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const { catalog: catalogKey } = useParams()
  const active = CATALOGS.find((catalog) => catalog.key === catalogKey) ?? CATALOGS[0]
  const activeKey = active.key
  const CatalogIcon = CATALOG_ICONS[activeKey] ?? Tag

  const [form, setForm] = useState<Record<string, string | boolean>>(() =>
    emptyForm(active),
  )
  const [editingId, setEditingId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<CatalogItem | null>(null)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['catalogs', activeKey],
    queryFn: async () => {
      const res = await api.get<CatalogItem[]>(`/admin/catalogs/${activeKey}`)
      return res.data
    },
  })

  function buildPayload(): Record<string, unknown> {
    const payload: Record<string, unknown> = {}
    for (const field of active.fields) {
      payload[field.name] =
        field.type === 'checkbox'
          ? Boolean(form[field.name])
          : String(form[field.name] ?? '')
    }
    return payload
  }

  function finishSuccess(): void {
    setError('')
    setEditingId(null)
    setForm(emptyForm(active))
    setIsModalOpen(false)
    queryClient.invalidateQueries({ queryKey: ['catalogs'] })
    toast.success('Catálogo actualizado', 'Los registros se guardaron correctamente.')
  }

  const createItem = useMutation({
    mutationFn: async () => {
      await api.post(`/admin/catalogs/${activeKey}`, buildPayload())
    },
    onSuccess: finishSuccess,
    onError: (err: unknown) => {
      setError(readApiError(err, 'No se pudo crear el registro'))
    },
  })

  const updateItem = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: number
      payload: Record<string, unknown>
    }) => {
      await api.put(`/admin/catalogs/${activeKey}/${id}`, payload)
    },
    onSuccess: finishSuccess,
    onError: (err: unknown) => {
      setError(readApiError(err, 'No se pudo actualizar el registro'))
    },
  })

  const deleteItem = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/admin/catalogs/${activeKey}/${id}`)
    },
    onSuccess: () => {
      setError('')
      setDeleteTarget(null)
      queryClient.invalidateQueries({ queryKey: ['catalogs'] })
      toast.success('Registro eliminado', 'El registro se quitó del catálogo.')
    },
    onError: (err: unknown) => {
      setError(readApiError(err, 'No se pudo eliminar el registro'))
      setDeleteTarget(null)
    },
  })

  function startEdit(item: CatalogItem): void {
    setEditingId(Number(item[active.pk]))
    const values: Record<string, string | boolean> = {}
    for (const field of active.fields) {
      values[field.name] =
        field.type === 'checkbox'
          ? Boolean(item[field.name])
          : String(item[field.name] ?? '')
    }
    setForm(values)
    setError('')
    setIsModalOpen(true)
  }

  function openCreate(): void {
    setEditingId(null)
    setForm(emptyForm(active))
    setError('')
    setIsModalOpen(true)
  }

  function cancelEdit(): void {
    setEditingId(null)
    setForm(emptyForm(active))
    setError('')
    setIsModalOpen(false)
  }

  const isSaving = createItem.isPending || updateItem.isPending
  const term = search.trim().toLowerCase()
  const filteredItems = (data ?? []).filter((item) => {
    if (!term) return true
    return active.fields.some((field) =>
      String(item[field.name] ?? '')
        .toLowerCase()
        .includes(term),
    )
  })

  const isSimple = active.fields.length === 1
  const itemName = (item: CatalogItem) =>
    String(item[active.fields[0].name] ?? `#${item[active.pk]}`)

  return (
    <section className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Administración', to: '/admin' },
          { label: 'Catálogos' },
          { label: active.label },
        ]}
      />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-control bg-primary/10 text-primary">
            <CatalogIcon className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
              Catálogo auxiliar
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-ink">
              {active.label}
            </h1>
            <p className="mt-1 max-w-xl text-sm text-ink-muted">
              {active.description}
            </p>
          </div>
        </div>

        <Button
          onClick={openCreate}
          leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
        >
          Nuevo {active.singular}
        </Button>
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Badge variant="neutral" size="md">
              {data?.length ?? 0} registros
            </Badge>
            {term && (
              <span className="text-xs text-ink-muted">
                {filteredItems.length} coincidencias
              </span>
            )}
          </div>

          <div className="w-full sm:w-72">
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={`Buscar en ${active.label.toLowerCase()}`}
              aria-label={`Buscar en ${active.label}`}
              leftSlot={<Search className="h-4 w-4" aria-hidden="true" />}
            />
          </div>
        </CardContent>
      </Card>

      {error && (
        <p
          role="alert"
          className="rounded-control border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
        >
          {error}
        </p>
      )}

      {isLoading ? (
        <div
          className={cn(
            'grid gap-3',
            isSimple ? 'sm:grid-cols-2 xl:grid-cols-3' : 'grid-cols-1',
          )}
          aria-hidden="true"
        >
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-20 rounded-card" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          title={`No pudimos cargar ${active.label.toLowerCase()}`}
          description="Revisa tu conexión e intenta de nuevo para consultar el catálogo."
          onRetry={() => refetch()}
        />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={<CatalogIcon className="h-6 w-6" aria-hidden="true" />}
          title={
            term
              ? 'Sin coincidencias'
              : `Aún no hay ${active.label.toLowerCase()}`
          }
          description={
            term
              ? 'Prueba con otro término de búsqueda.'
              : `Agrega el primer ${active.singular} para comenzar a organizar el catálogo.`
          }
          action={
            term ? (
              <Button variant="secondary" onClick={() => setSearch('')}>
                Limpiar búsqueda
              </Button>
            ) : (
              <Button
                onClick={openCreate}
                leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              >
                Nuevo {active.singular}
              </Button>
            )
          }
        />
      ) : isSimple ? (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filteredItems.map((item) => (
            <li key={String(item[active.pk])}>
              <Card padding="sm" className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sand text-ink-muted">
                    <CatalogIcon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      {itemName(item)}
                    </p>
                    <p className="text-xs text-ink-muted">
                      ID {String(item[active.pk])}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => startEdit(item)}
                    aria-label={`Editar ${itemName(item)}`}
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Eliminar ${itemName(item)}`}
                    className="text-danger hover:bg-danger/10"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead className="border-b border-line bg-sand/60 text-xs uppercase tracking-wider text-ink-muted">
                <tr>
                  {active.fields.map((field) => (
                    <th key={field.name} className="px-4 py-3 font-semibold">
                      {field.label}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredItems.map((item) => (
                  <tr
                    key={String(item[active.pk])}
                    className="transition-colors hover:bg-sand/30"
                  >
                    {active.fields.map((field) => (
                      <td key={field.name} className="px-4 py-3 text-ink">
                        {field.type === 'checkbox' ? (
                          <Badge
                            variant={item[field.name] ? 'success' : 'neutral'}
                            size="sm"
                          >
                            {item[field.name] ? 'Activo' : 'Inactivo'}
                          </Badge>
                        ) : (
                          String(item[field.name] ?? '—')
                        )}
                      </td>
                    ))}
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => startEdit(item)}
                          aria-label={`Editar ${itemName(item)}`}
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteTarget(item)}
                          aria-label={`Eliminar ${itemName(item)}`}
                          className="text-danger hover:bg-danger/10"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={isModalOpen}
        onClose={cancelEdit}
        title={
          editingId !== null
            ? `Editar ${active.singular}`
            : `Nuevo ${active.singular}`
        }
        description={active.description}
        size="md"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={cancelEdit}
              disabled={isSaving}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="catalog-form"
              loading={isSaving}
            >
              {editingId !== null ? 'Guardar cambios' : 'Agregar'}
            </Button>
          </>
        }
      >
        <form
          id="catalog-form"
          onSubmit={(event) => {
            event.preventDefault()
            if (editingId !== null) {
              updateItem.mutate({ id: editingId, payload: buildPayload() })
            } else {
              createItem.mutate()
            }
          }}
          className="space-y-4"
        >
          {active.fields.map((field) =>
            field.type === 'checkbox' ? (
              <Field key={field.name} label={field.label}>
                <div className="flex h-10 items-center rounded-control border border-line bg-cream px-3.5">
                  <Checkbox
                    id={`catalog-${field.name}`}
                    checked={Boolean(form[field.name])}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        [field.name]: event.target.checked,
                      }))
                    }
                    label={form[field.name] ? 'Activo' : 'Inactivo'}
                  />
                </div>
              </Field>
            ) : (
              <Field
                key={field.name}
                label={field.label}
                htmlFor={`catalog-${field.name}`}
                required
              >
                <Input
                  id={`catalog-${field.name}`}
                  type={
                    field.type === 'email'
                      ? 'email'
                      : field.type === 'tel'
                        ? 'tel'
                        : 'text'
                  }
                  value={String(form[field.name] ?? '')}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      [field.name]: event.target.value,
                    }))
                  }
                  required
                />
              </Field>
            ),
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

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteItem.mutate(Number(deleteTarget[active.pk]))
          }
        }}
        title={`Eliminar ${active.singular}`}
        message={
          deleteTarget
            ? `¿Seguro que deseas eliminar “${itemName(deleteTarget)}”? Esta acción no se puede deshacer.`
            : ''
        }
        confirmLabel="Eliminar"
        loading={deleteItem.isPending}
      />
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
    return response?.data?.error ?? response?.data?.message ?? fallback
  }

  return fallback
}

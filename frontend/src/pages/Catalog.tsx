import { useQuery } from '@tanstack/react-query'
import { useParams, useSearchParams } from 'react-router-dom'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Search, SlidersHorizontal } from 'lucide-react'
import { api } from '../services/api'
import { ProductCard } from '../components/products'
import {
  Breadcrumbs,
  Button,
  EmptyState,
  ErrorState,
  Input,
  Select,
  SkeletonCard,
} from '../components/ui'
import type { Product } from '../types'

interface Category {
  id_tipo: number
  nombre_tipo: string
  total_productos: number
}

export default function Catalog() {
  const { tipo } = useParams<{ tipo?: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = (searchParams.get('q') ?? '').trim()
  const [search, setSearch] = useState(query)
  const [selectedType, setSelectedType] = useState(tipo ?? '')

  useEffect(() => {
    setSelectedType(tipo ?? '')
  }, [tipo])

  useEffect(() => {
    setSearch(query)
  }, [query])

  const productsQuery = useQuery({
    queryKey: ['products', query],
    queryFn: async () => {
      const res = await api.get<Product[]>('/products', {
        params: { q: query || undefined },
      })
      return res.data
    },
  })

  const categoriesQuery = useQuery({
    queryKey: ['catalog-categories'],
    queryFn: async () => {
      const res = await api.get<Category[]>('/categories')
      return res.data
    },
  })

  const types = useMemo(() => {
    if (categoriesQuery.data) {
      return categoriesQuery.data.map((category) => category.nombre_tipo)
    }

    return Array.from(
      new Set(
        (productsQuery.data ?? [])
          .map((product) => product.tipo)
          .filter(Boolean) as string[],
      ),
    ).sort()
  }, [categoriesQuery.data, productsQuery.data])

  const visible = useMemo(
    () =>
      (productsQuery.data ?? []).filter(
        (product) => !selectedType || product.tipo === selectedType,
      ),
    [productsQuery.data, selectedType],
  )

  const hasFilters = Boolean(query || selectedType)

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    const trimmed = search.trim()
    const next = new URLSearchParams(searchParams)

    if (trimmed) {
      next.set('q', trimmed)
    } else {
      next.delete('q')
    }

    setSearchParams(next, { replace: true })
  }

  function handleClearFilters(): void {
    setSearch('')
    setSelectedType('')

    const next = new URLSearchParams(searchParams)
    next.delete('q')
    setSearchParams(next, { replace: true })
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Breadcrumbs
        items={[
          { label: 'Inicio', to: '/' },
          { label: 'Catálogo', to: selectedType ? '/catalog' : undefined },
          ...(selectedType ? [{ label: selectedType }] : []),
        ]}
      />

      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
            Catálogo
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-ink sm:text-4xl">
            {selectedType || 'Todas las gorras'}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
            Gorras urbanas y streetwear con stock real. Filtra por categoría o
            busca tu modelo favorito.
          </p>
        </div>

        <p
          className="rounded-pill border border-line bg-cream px-4 py-2 text-sm font-medium text-ink shadow-soft"
          aria-live="polite"
        >
          {productsQuery.isLoading
            ? 'Cargando productos…'
            : `${visible.length} ${
                visible.length === 1 ? 'resultado' : 'resultados'
              }`}
        </p>
      </div>

      {/* Búsqueda y categoría */}
      <form
        role="search"
        aria-label="Buscar y filtrar productos"
        onSubmit={handleSearchSubmit}
        className="mt-6 grid gap-3 rounded-card border border-line bg-cream p-3 shadow-soft sm:grid-cols-[minmax(0,1fr)_14rem_auto_auto]"
      >
        <Input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar gorras, marcas..."
          aria-label="Buscar gorras o marcas"
          leftSlot={<Search className="h-4 w-4" aria-hidden="true" />}
        />

        <Select
          value={selectedType}
          onChange={(event) => setSelectedType(event.target.value)}
          aria-label="Filtrar por categoría"
        >
          <option value="">Todas las categorías</option>
          {types.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </Select>

        <Button type="submit" leftIcon={<Search className="h-4 w-4" />}>
          Buscar
        </Button>

        {hasFilters ? (
          <Button type="button" variant="ghost" onClick={handleClearFilters}>
            Limpiar
          </Button>
        ) : (
          <span className="hidden items-center justify-center gap-1.5 rounded-control px-3 text-xs text-ink-muted sm:inline-flex">
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Filtros
          </span>
        )}
      </form>

      {productsQuery.isLoading && (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <SkeletonCard key={index} />
          ))}
        </div>
      )}

      {productsQuery.isError && (
        <ErrorState
          className="mt-8"
          title="No pudimos cargar el catálogo"
          description="Revisa tu conexión y vuelve a intentarlo. Si el problema continúa, contacta a soporte."
          onRetry={() => productsQuery.refetch()}
        />
      )}

      {!productsQuery.isLoading &&
        !productsQuery.isError &&
        visible.length === 0 && (
          <EmptyState
            className="mt-8"
            title="No encontramos productos"
            description={
              hasFilters
                ? 'Prueba con otra búsqueda, cambia de categoría o limpia los filtros.'
                : 'Todavía no hay productos publicados. Vuelve pronto para descubrir la nueva colección.'
            }
            action={
              hasFilters ? (
                <Button variant="secondary" onClick={handleClearFilters}>
                  Limpiar filtros
                </Button>
              ) : undefined
            }
          />
        )}

      {visible.length > 0 && (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((product) => (
            <ProductCard key={product.id_producto} product={product} />
          ))}
        </div>
      )}
    </section>
  )
}

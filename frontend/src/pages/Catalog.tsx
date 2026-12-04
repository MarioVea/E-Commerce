import { useQuery } from '@tanstack/react-query'
import {
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom'
import { useEffect, useState, type FormEvent } from 'react'
import { Search, SlidersHorizontal } from 'lucide-react'
import { api } from '../services/api'
import { ProductCard } from '../components/products'
import {
  CatalogFilters,
  type CatalogFiltersValue,
} from '../components/catalog'
import {
  Breadcrumbs,
  Button,
  EmptyState,
  ErrorState,
  Input,
  Pagination,
  Select,
  SkeletonCard,
} from '../components/ui'
import type { Brand, Category, Product } from '../types'

const PAGE_SIZE = 12

function setOptionalParam(
  params: URLSearchParams,
  key: string,
  value: string,
): void {
  const trimmed = value.trim()

  if (trimmed) {
    params.set(key, trimmed)
  } else {
    params.delete(key)
  }
}

export default function Catalog() {
  const { tipo } = useParams<{ tipo?: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

  const query = (searchParams.get('q') ?? '').trim()
  const order = searchParams.get('orden') ?? ''
  const parsedPage = Number.parseInt(searchParams.get('page') ?? '1', 10)
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1
  const filters: CatalogFiltersValue = {
    tipo: tipo ?? '',
    marca: searchParams.get('marca') ?? '',
    precioMin: searchParams.get('precio_min') ?? '',
    precioMax: searchParams.get('precio_max') ?? '',
    disponible: searchParams.get('disponible') === 'true',
  }

  const [search, setSearch] = useState(query)
  const [filtersOpen, setFiltersOpen] = useState(false)

  useEffect(() => {
    setSearch(query)
  }, [query])

  const productsQuery = useQuery({
    queryKey: ['products', query, filters.tipo, filters.marca, filters.precioMin, filters.precioMax, filters.disponible, order],
    queryFn: async () => {
      const res = await api.get<Product[]>('/products', {
        params: {
          q: query || undefined,
          tipo: filters.tipo || undefined,
          marca: filters.marca || undefined,
          precio_min: filters.precioMin || undefined,
          precio_max: filters.precioMax || undefined,
          disponible: filters.disponible ? 'true' : undefined,
          orden: order || undefined,
        },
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

  const brandsQuery = useQuery({
    queryKey: ['catalog-brands'],
    queryFn: async () => {
      const res = await api.get<Brand[]>('/brands')
      return res.data
    },
  })

  const products = productsQuery.data ?? []
  const hasFilters = Boolean(
    query ||
      filters.tipo ||
      filters.marca ||
      filters.precioMin ||
      filters.precioMax ||
      filters.disponible,
  )
  const activeFilterCount = [
    filters.tipo,
    filters.marca,
    filters.precioMin || filters.precioMax,
    filters.disponible ? 'disponible' : '',
  ].filter(Boolean).length

  const totalPages = Math.max(1, Math.ceil(products.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const firstItem =
    products.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1
  const lastItem = Math.min(currentPage * PAGE_SIZE, products.length)
  const paginatedProducts = products.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  )

  useEffect(() => {
    if (
      productsQuery.isLoading ||
      productsQuery.isError ||
      products.length === 0 ||
      page === currentPage
    ) {
      return
    }

    const next = new URLSearchParams(searchParams)
    if (currentPage > 1) {
      next.set('page', String(currentPage))
    } else {
      next.delete('page')
    }
    setSearchParams(next, { replace: true })
  }, [
    currentPage,
    page,
    products.length,
    productsQuery.isError,
    productsQuery.isLoading,
    searchParams,
    setSearchParams,
  ])

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    const next = new URLSearchParams(searchParams)
    setOptionalParam(next, 'q', search)
    next.delete('page')
    setSearchParams(next, { replace: true })
  }

  function handleOrderChange(value: string): void {
    const next = new URLSearchParams(searchParams)
    setOptionalParam(next, 'orden', value)
    next.delete('page')
    setSearchParams(next, { replace: true })
  }

  function handlePageChange(nextPage: number): void {
    const next = new URLSearchParams(searchParams)
    if (nextPage > 1) {
      next.set('page', String(nextPage))
    } else {
      next.delete('page')
    }
    setSearchParams(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleApplyFilters(nextFilters: CatalogFiltersValue): void {
    const next = new URLSearchParams(searchParams)
    next.delete('tipo')
    next.delete('page')
    setOptionalParam(next, 'marca', nextFilters.marca)
    setOptionalParam(next, 'precio_min', nextFilters.precioMin)
    setOptionalParam(next, 'precio_max', nextFilters.precioMax)

    if (nextFilters.disponible) {
      next.set('disponible', 'true')
    } else {
      next.delete('disponible')
    }

    navigate(
      {
        pathname: nextFilters.tipo
          ? `/catalog/${encodeURIComponent(nextFilters.tipo)}`
          : '/catalog',
        search: next.toString(),
      },
      { replace: true },
    )
    setFiltersOpen(false)
  }

  function handleClearFilters(): void {
    const next = new URLSearchParams()
    if (query) next.set('q', query)
    if (order) next.set('orden', order)
    navigate(
      {
        pathname: '/catalog',
        search: next.toString(),
      },
      { replace: true },
    )
    setFiltersOpen(false)
  }

  function handleResetAll(): void {
    navigate('/catalog', { replace: true })
    setFiltersOpen(false)
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Breadcrumbs
        items={[
          { label: 'Inicio', to: '/' },
          {
            label: 'Catálogo',
            to: filters.tipo ? '/catalog' : undefined,
          },
          ...(filters.tipo ? [{ label: filters.tipo }] : []),
        ]}
      />

      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
            Catálogo
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-ink sm:text-4xl">
            {filters.tipo || 'Todas las gorras'}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
            Gorras urbanas y streetwear con stock real. Ajusta los filtros para
            encontrar tu modelo ideal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <p
            className="rounded-pill border border-line bg-cream px-4 py-2 text-sm font-medium text-ink shadow-soft"
            aria-live="polite"
          >
            {productsQuery.isLoading
              ? 'Cargando productos…'
              : `${products.length} ${
                  products.length === 1 ? 'resultado' : 'resultados'
                }`}
          </p>

          <div className="flex items-center gap-2">
            <label
              htmlFor="catalog-order"
              className="hidden text-xs font-medium text-ink-muted sm:block"
            >
              Ordenar por
            </label>
            <Select
              id="catalog-order"
              uiSize="sm"
              value={order}
              onChange={(event) => handleOrderChange(event.target.value)}
              aria-label="Ordenar productos"
              className="w-48"
            >
              <option value="">Recomendados</option>
              <option value="popularidad">Más populares</option>
              <option value="novedad">Más recientes</option>
              <option value="precio_asc">Precio: menor a mayor</option>
              <option value="precio_desc">Precio: mayor a menor</option>
            </Select>
          </div>

          <Button
            variant="secondary"
            className="lg:hidden"
            onClick={() => setFiltersOpen((open) => !open)}
            leftIcon={<SlidersHorizontal className="h-4 w-4" />}
            aria-expanded={filtersOpen}
            aria-controls="panel-filtros"
          >
            Filtros{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </Button>
        </div>
      </div>

      {/* Búsqueda */}
      <form
        role="search"
        aria-label="Buscar productos"
        onSubmit={handleSearchSubmit}
        className="mt-6 flex flex-col gap-2 rounded-card border border-line bg-cream p-3 shadow-soft sm:flex-row"
      >
        <Input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar gorras, marcas..."
          aria-label="Buscar gorras o marcas"
          leftSlot={<Search className="h-4 w-4" aria-hidden="true" />}
        />
        <Button type="submit" leftIcon={<Search className="h-4 w-4" />}>
          Buscar
        </Button>
      </form>

      <div className="mt-6 grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:items-start">
        <aside
          id="panel-filtros"
          className={filtersOpen ? 'block' : 'hidden lg:block'}
        >
          <div className="lg:sticky lg:top-24">
            <CatalogFilters
              categories={categoriesQuery.data ?? []}
              brands={brandsQuery.data ?? []}
              value={filters}
              onApply={handleApplyFilters}
              onClear={handleClearFilters}
            />
          </div>
        </aside>

        <div className="min-w-0">
          {productsQuery.isLoading && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => (
                <SkeletonCard key={index} />
              ))}
            </div>
          )}

          {productsQuery.isError && (
            <ErrorState
              title="No pudimos cargar el catálogo"
              description="Revisa tu conexión y vuelve a intentarlo. Si el problema continúa, contacta a soporte."
              onRetry={() => productsQuery.refetch()}
            />
          )}

          {!productsQuery.isLoading &&
            !productsQuery.isError &&
            products.length === 0 && (
              <EmptyState
                title="No encontramos productos"
                description={
                  hasFilters
                    ? 'Prueba con otra búsqueda, cambia los filtros o restablece el catálogo.'
                    : 'Todavía no hay productos publicados. Vuelve pronto para descubrir la nueva colección.'
                }
                action={
                  hasFilters ? (
                    <Button variant="secondary" onClick={handleResetAll}>
                      Limpiar filtros
                    </Button>
                  ) : undefined
                }
              />
            )}

          {products.length > 0 && (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {paginatedProducts.map((product) => (
                  <ProductCard key={product.id_producto} product={product} />
                ))}
              </div>

              <div className="mt-8 flex flex-col items-center gap-3">
                <Pagination
                  page={currentPage}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                />
                <p className="text-xs text-ink-muted">
                  Mostrando {firstItem}–{lastItem} de {products.length}{' '}
                  {products.length === 1 ? 'producto' : 'productos'}
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}

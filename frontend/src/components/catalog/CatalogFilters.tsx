import { useEffect, useState, type FormEvent } from 'react'
import { Button, Checkbox, Field, Input, Select } from '../ui'
import { cn } from '../../utils/cn'
import type { Brand, Category } from '../../types'

export interface CatalogFiltersValue {
  tipo: string
  marca: string
  precioMin: string
  precioMax: string
  disponible: boolean
}

export interface CatalogFiltersProps {
  categories: Category[]
  brands: Brand[]
  value: CatalogFiltersValue
  onApply: (value: CatalogFiltersValue) => void
  onClear: () => void
  className?: string
}

/**
 * Panel de filtros del catálogo: categoría, marca, rango de precio y disponibilidad.
 */
export function CatalogFilters({
  categories,
  brands,
  value,
  onApply,
  onClear,
  className,
}: CatalogFiltersProps) {
  const [draft, setDraft] = useState<CatalogFiltersValue>(value)
  const [error, setError] = useState('')

  useEffect(() => {
    setDraft(value)
    setError('')
  }, [
    value.tipo,
    value.marca,
    value.precioMin,
    value.precioMax,
    value.disponible,
  ])

  function update<K extends keyof CatalogFiltersValue>(
    key: K,
    next: CatalogFiltersValue[K],
  ): void {
    setDraft((current) => ({ ...current, [key]: next }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()

    const precioMin = draft.precioMin.trim()
    const precioMax = draft.precioMax.trim()

    if (
      precioMin &&
      precioMax &&
      Number(precioMin) > Number(precioMax)
    ) {
      setError('El precio mínimo no puede ser mayor que el máximo.')
      return
    }

    setError('')
    onApply({ ...draft, precioMin, precioMax })
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-label="Filtros del catálogo"
      className={cn(
        'rounded-card border border-line bg-cream p-4 shadow-soft sm:p-5',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold text-ink">Filtros</h2>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClear}
          className="h-8 px-2 text-xs"
        >
          Limpiar
        </Button>
      </div>

      <div className="mt-5 space-y-5">
        <Field label="Categoría" htmlFor="filtro-categoria">
          <Select
            id="filtro-categoria"
            value={draft.tipo}
            onChange={(event) => update('tipo', event.target.value)}
          >
            <option value="">Todas las categorías</option>
            {categories.map((category) => (
              <option key={category.id_tipo} value={category.nombre_tipo}>
                {category.nombre_tipo} ({category.total_productos})
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Marca" htmlFor="filtro-marca">
          <Select
            id="filtro-marca"
            value={draft.marca}
            onChange={(event) => update('marca', event.target.value)}
          >
            <option value="">Todas las marcas</option>
            {brands.map((brand) => (
              <option key={brand.id_marca} value={brand.nombre_marca}>
                {brand.nombre_marca}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Precio (MXN)" error={error}>
          <div className="grid grid-cols-2 gap-2">
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              placeholder="Mínimo"
              aria-label="Precio mínimo"
              value={draft.precioMin}
              onChange={(event) => update('precioMin', event.target.value)}
            />
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              placeholder="Máximo"
              aria-label="Precio máximo"
              value={draft.precioMax}
              onChange={(event) => update('precioMax', event.target.value)}
            />
          </div>
        </Field>

        <div className="border-t border-line pt-4">
          <Checkbox
            id="filtro-disponible"
            label="Solo productos disponibles"
            description="Excluye las gorras agotadas."
            checked={draft.disponible}
            onChange={(event) => update('disponible', event.target.checked)}
          />
        </div>

        <Button type="submit" fullWidth>
          Aplicar filtros
        </Button>
      </div>
    </form>
  )
}

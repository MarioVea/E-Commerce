import { Plus, Trash2, Wand2 } from 'lucide-react'
import type { Color, Talla } from '../../types'
import {
  Badge,
  Button,
  Card,
  CardContent,
  Field,
  Input,
  Select,
} from '../ui'

export interface VariantDraft {
  key: string
  id_producto_color?: number
  id_color: string
  id_talla: string
  precio_compra: string
  precio_venta: string
  stock: string
}

export interface VariantDraftErrors {
  id_color?: string
  id_talla?: string
  precio_compra?: string
  precio_venta?: string
  stock?: string
}

export interface ProductVariantsEditorProps {
  variants: VariantDraft[]
  colors: Color[]
  sizes: Talla[]
  errors: Record<string, VariantDraftErrors>
  canAdd: boolean
  canRemove: boolean
  onChange: (
    key: string,
    field: Exclude<keyof VariantDraft, 'key' | 'id_producto_color'>,
    value: string,
  ) => void
  onAdd: () => void
  onRemove: (key: string) => void
}

function calculateMargin(purchase: string, sale: string): number | null {
  const purchaseValue = Number(purchase) || 0
  const saleValue = Number(sale) || 0

  if (saleValue <= 0) return null
  return ((saleValue - purchaseValue) / saleValue) * 100
}

/**
 * Editor visual de variantes de producto: color, talla, precios y stock.
 */
export function ProductVariantsEditor({
  variants,
  colors,
  sizes,
  errors,
  canAdd,
  canRemove,
  onChange,
  onAdd,
  onRemove,
}: ProductVariantsEditorProps) {
  return (
    <div className="space-y-4">
      {variants.length === 0 ? (
        <div className="rounded-control border border-dashed border-line bg-canvas px-4 py-8 text-center">
          <p className="text-sm font-medium text-ink">
            Este producto no tiene variantes registradas.
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Agrega al menos una combinación de color y talla.
          </p>
          {canAdd && (
            <Button
              variant="secondary"
              size="sm"
              className="mt-4"
              onClick={onAdd}
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            >
              Agregar variante
            </Button>
          )}
        </div>
      ) : (
        variants.map((variant, index) => {
          const variantErrors = errors[variant.key] ?? {}
          const margin = calculateMargin(
            variant.precio_compra,
            variant.precio_venta,
          )
          const colorName =
            colors.find((color) => String(color.id_color) === variant.id_color)
              ?.nombre_color ?? 'Color pendiente'
          const sizeName =
            sizes.find((size) => String(size.id_talla) === variant.id_talla)
              ?.clave_talla ?? 'Talla pendiente'

          return (
            <Card
              key={variant.key}
              variant="outlined"
              padding="sm"
              className="relative"
            >
              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-ink">
                      Variante {index + 1}
                    </p>
                    <Badge variant="neutral" size="sm">
                      {colorName}
                    </Badge>
                    <Badge variant="neutral" size="sm">
                      {sizeName}
                    </Badge>
                  </div>

                  {canRemove && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onRemove(variant.key)}
                      className="text-danger hover:bg-danger/10"
                      leftIcon={
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      }
                    >
                      Quitar
                    </Button>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Field
                    label="Color"
                    htmlFor={`${variant.key}-color`}
                    required
                    error={variantErrors.id_color}
                  >
                    <Select
                      id={`${variant.key}-color`}
                      value={variant.id_color}
                      onChange={(event) =>
                        onChange(variant.key, 'id_color', event.target.value)
                      }
                      error={Boolean(variantErrors.id_color)}
                    >
                      <option value="">Selecciona un color</option>
                      {colors.map((color) => (
                        <option key={color.id_color} value={color.id_color}>
                          {color.nombre_color}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  <Field
                    label="Talla"
                    htmlFor={`${variant.key}-talla`}
                    required
                    error={variantErrors.id_talla}
                  >
                    <Select
                      id={`${variant.key}-talla`}
                      value={variant.id_talla}
                      onChange={(event) =>
                        onChange(variant.key, 'id_talla', event.target.value)
                      }
                      error={Boolean(variantErrors.id_talla)}
                    >
                      <option value="">Selecciona una talla</option>
                      {sizes.map((size) => (
                        <option key={size.id_talla} value={size.id_talla}>
                          {size.clave_talla} — {size.nombre_talla}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <Field
                    label="Precio de compra"
                    htmlFor={`${variant.key}-compra`}
                    error={variantErrors.precio_compra}
                  >
                    <Input
                      id={`${variant.key}-compra`}
                      type="number"
                      min={0}
                      step="0.01"
                      value={variant.precio_compra}
                      onChange={(event) =>
                        onChange(
                          variant.key,
                          'precio_compra',
                          event.target.value,
                        )
                      }
                      error={Boolean(variantErrors.precio_compra)}
                      placeholder="0.00"
                    />
                  </Field>

                  <Field
                    label="Precio de venta"
                    htmlFor={`${variant.key}-venta`}
                    required
                    error={variantErrors.precio_venta}
                  >
                    <Input
                      id={`${variant.key}-venta`}
                      type="number"
                      min={0}
                      step="0.01"
                      value={variant.precio_venta}
                      onChange={(event) =>
                        onChange(variant.key, 'precio_venta', event.target.value)
                      }
                      error={Boolean(variantErrors.precio_venta)}
                      placeholder="0.00"
                    />
                  </Field>

                  <Field
                    label="Stock"
                    htmlFor={`${variant.key}-stock`}
                    error={variantErrors.stock}
                  >
                    <Input
                      id={`${variant.key}-stock`}
                      type="number"
                      min={0}
                      step={1}
                      value={variant.stock}
                      onChange={(event) =>
                        onChange(variant.key, 'stock', event.target.value)
                      }
                      error={Boolean(variantErrors.stock)}
                      placeholder="0"
                    />
                  </Field>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
                  <p className="flex items-center gap-1.5 text-xs text-ink-muted">
                    <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Margen de ganancia
                  </p>
                  <span
                    className={
                      margin !== null && margin < 0
                        ? 'text-sm font-semibold text-danger tabular-nums'
                        : 'text-sm font-semibold text-success tabular-nums'
                    }
                  >
                    {margin !== null ? `${margin.toFixed(2)}%` : '—'}
                  </span>
                </div>
              </CardContent>
            </Card>
          )
        })
      )}

      {canAdd && variants.length > 0 && (
        <Button
          variant="secondary"
          onClick={onAdd}
          leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
        >
          Agregar variante
        </Button>
      )}
    </div>
  )
}

import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { CheckCircle2, Tag, X } from 'lucide-react'
import { api } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import type { CartItem, CouponValidationResult } from '../../types'
import { Button, Field, Input, formatCurrency } from '../ui'

function readApiError(error: unknown): string {
  const fallback = 'No pudimos validar este cupón. Intenta nuevamente.'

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

export interface CouponFieldProps {
  items: CartItem[]
  appliedCoupon: CouponValidationResult | null
  onApplyCoupon: (result: CouponValidationResult) => void
  onRemoveCoupon: () => void
}

export function CouponField({
  items,
  appliedCoupon,
  onApplyCoupon,
  onRemoveCoupon,
}: CouponFieldProps) {
  const toast = useToast()
  const [code, setCode] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const validateMutation = useMutation({
    mutationFn: async (codigo: string) => {
      const response = await api.post<CouponValidationResult>(
        '/coupons/validate',
        {
          codigo,
          items: items.map((item) => ({
            id_producto_color: item.id_producto_color,
            cantidad: item.cantidad,
          })),
        },
      )
      return response.data
    },
    onSuccess: (result) => {
      setErrorMessage('')
      setCode('')
      onApplyCoupon(result)
      toast.success(
        'Cupón aplicado',
        `Se aplicó un descuento de ${formatCurrency(result.descuento)}.`,
      )
    },
    onError: (error: unknown) => {
      setErrorMessage(readApiError(error))
    },
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()

    const trimmed = code.trim().toUpperCase()
    if (!trimmed) {
      setErrorMessage('Ingresa un código de cupón.')
      return
    }

    setErrorMessage('')
    validateMutation.mutate(trimmed)
  }

  if (appliedCoupon) {
    const { cupon, descuento } = appliedCoupon
    const benefitLabel =
      cupon.tipo_descuento === 'porcentaje'
        ? `${cupon.valor}% de descuento`
        : `${formatCurrency(cupon.valor)} de descuento`

    return (
      <div className="rounded-control border border-success/30 bg-success/10 px-3.5 py-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-success"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">
                Cupón <span className="font-mono">{cupon.codigo}</span> aplicado
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                {benefitLabel} · Ahorras {formatCurrency(descuento)}
              </p>
              {cupon.descripcion && (
                <p className="mt-0.5 text-xs text-ink-muted">
                  {cupon.descripcion}
                </p>
              )}
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              onRemoveCoupon()
              toast.info('Cupón quitado')
            }}
            aria-label="Quitar cupón"
            className="h-7 px-2 text-xs text-ink-muted hover:text-danger"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Quitar
          </Button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-2">
      <Field
        label="Cupón de descuento"
        htmlFor="checkout-coupon"
        error={errorMessage}
      >
        <div className="flex items-stretch gap-2">
          <div className="min-w-0 flex-1">
            <Input
              id="checkout-coupon"
              name="coupon"
              type="text"
              uiSize="sm"
              placeholder="Ingresa tu código"
              value={code}
              error={Boolean(errorMessage)}
              leftSlot={<Tag className="h-4 w-4" aria-hidden="true" />}
              onChange={(event) => {
                setCode(event.target.value.toUpperCase())
                if (errorMessage) setErrorMessage('')
              }}
            />
          </div>
          <Button
            type="submit"
            variant="secondary"
            size="sm"
            loading={validateMutation.isPending}
          >
            Aplicar
          </Button>
        </div>
      </Field>
    </form>
  )
}

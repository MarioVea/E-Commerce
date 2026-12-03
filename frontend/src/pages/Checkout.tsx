import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  MapPin,
  PackageCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react'
import { api } from '../services/api'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import type {
  Address,
  CouponValidationResult,
  PaymentMethod,
  ShippingMethod,
} from '../types'
import { cn } from '../utils/cn'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Price,
  Stepper,
  formatCurrency,
  type StepItem,
} from '../components/ui'
import { buttonBaseClasses, buttonVariantClasses } from '../components/ui/buttonStyles'
import {
  AddressStep,
  CouponField,
  PaymentStep,
  ShippingStep,
  formatAddressSummary,
  formatEstimatedDays,
} from '../components/checkout'

const CHECKOUT_STEPS: StepItem[] = [
  {
    id: 'address',
    label: 'Dirección',
    description: 'Punto de entrega',
  },
  {
    id: 'shipping',
    label: 'Envío',
    description: 'Método y tiempos',
  },
  {
    id: 'payment',
    label: 'Pago',
    description: 'Forma de pago',
  },
  {
    id: 'review',
    label: 'Revisión',
    description: 'Confirmar pedido',
  },
]

function readApiError(error: unknown): string {
  const fallback = 'No se pudo completar la compra. Intenta de nuevo.'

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

export default function Checkout() {
  const { items, count, total, clear } = useCart()
  const toast = useToast()
  const navigate = useNavigate()

  const [currentStep, setCurrentStep] = useState(0)
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null)
  const [selectedShipping, setSelectedShipping] =
    useState<ShippingMethod | null>(null)
  const [selectedPayment, setSelectedPayment] =
    useState<PaymentMethod | null>(null)
  const [appliedCoupon, setAppliedCoupon] =
    useState<CouponValidationResult | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const isFirstStep = currentStep === 0
  const isLastStep = currentStep === CHECKOUT_STEPS.length - 1

  function handleNextStep(): void {
    if (currentStep === 0 && !selectedAddress) {
      setError('Selecciona o guarda una dirección de envío para continuar.')
      return
    }
    if (currentStep === 1 && !selectedShipping) {
      setError('Selecciona un método de envío para continuar.')
      return
    }
    if (currentStep === 2 && !selectedPayment) {
      setError('Selecciona un método de pago para continuar.')
      return
    }

    setError('')
    setCurrentStep((step) => Math.min(step + 1, CHECKOUT_STEPS.length - 1))
  }

  function handlePreviousStep(): void {
    setError('')
    setCurrentStep((step) => Math.max(step - 1, 0))
  }

  function handleStepClick(index: number): void {
    if (index < currentStep) {
      setError('')
      setCurrentStep(index)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!isLastStep) {
      handleNextStep()
      return
    }

    if (!selectedAddress) {
      setCurrentStep(0)
      setError('Selecciona una dirección de envío antes de confirmar tu compra.')
      return
    }

    if (!selectedShipping) {
      setCurrentStep(1)
      setError('Selecciona un método de envío antes de confirmar tu compra.')
      return
    }

    if (!selectedPayment) {
      setCurrentStep(2)
      setError('Selecciona un método de pago antes de confirmar tu compra.')
      return
    }

    setError('')
    setLoading(true)

    try {
      await api.post('/orders', {
        items: items.map((item) => ({
          id_producto_color: item.id_producto_color,
          cantidad: item.cantidad,
        })),
        codigo_cupon: appliedCoupon?.cupon.codigo,
        id_direccion_envio: selectedAddress.id_direccion,
        id_metodo_envio: selectedShipping.id_metodo_envio,
        id_metodo_pago: selectedPayment.id_metodo_pago,
      })
      clear()
      toast.success(
        'Pedido confirmado',
        'Tu compra se registró correctamente.',
      )
      navigate('/account/orders')
    } catch (err: unknown) {
      setError(readApiError(err))
    } finally {
      setLoading(false)
    }
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingBag className="h-6 w-6" aria-hidden="true" />}
        title="No hay productos en tu carrito"
        description="Agrega al menos una gorra antes de iniciar el proceso de compra."
        action={
          <Link
            to="/catalog"
            className={cn(
              buttonBaseClasses,
              buttonVariantClasses.primary,
              'h-10 px-5 text-sm',
            )}
          >
            Explorar catálogo
          </Link>
        }
      />
    )
  }

  const activeStep = CHECKOUT_STEPS[currentStep]

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark dark:text-primary">
          Finalizar compra
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
          Checkout
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Completa los 4 pasos para revisar y confirmar tu pedido.
        </p>
      </div>

      <Stepper
        steps={CHECKOUT_STEPS}
        currentStep={currentStep}
        onStepClick={handleStepClick}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:items-start">
        <div className="space-y-5">
          <Card>
            <CardHeader className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  {currentStep === 0 && (
                    <MapPin className="h-5 w-5" aria-hidden="true" />
                  )}
                  {currentStep === 1 && (
                    <Truck className="h-5 w-5" aria-hidden="true" />
                  )}
                  {currentStep === 2 && (
                    <CreditCard className="h-5 w-5" aria-hidden="true" />
                  )}
                  {currentStep === 3 && (
                    <PackageCheck className="h-5 w-5" aria-hidden="true" />
                  )}
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                    Paso {currentStep + 1} de {CHECKOUT_STEPS.length}
                  </p>
                  <CardTitle className="mt-0.5">{activeStep.label}</CardTitle>
                </div>
              </div>

              <Badge variant="neutral" size="sm">
                {activeStep.description}
              </Badge>
            </CardHeader>

            <CardContent className="space-y-5">
              {currentStep === 0 && (
                <AddressStep
                  selectedAddressId={selectedAddress?.id_direccion ?? null}
                  onSelectAddress={setSelectedAddress}
                  onStepErrorClear={() => setError('')}
                />
              )}

              {currentStep === 1 && (
                <ShippingStep
                  selectedMethodId={selectedShipping?.id_metodo_envio ?? null}
                  onSelectMethod={setSelectedShipping}
                  onStepErrorClear={() => setError('')}
                />
              )}

              {currentStep === 2 && (
                <PaymentStep
                  selectedMethodId={selectedPayment?.id_metodo_pago ?? null}
                  onSelectMethod={setSelectedPayment}
                  onStepErrorClear={() => setError('')}
                />
              )}

              {currentStep === 3 && (
                <div className="space-y-4">
                  {selectedAddress && (
                    <div className="rounded-control border border-line bg-sand/30 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                          Dirección de entrega
                        </p>
                        <button
                          type="button"
                          onClick={() => setCurrentStep(0)}
                          className="text-xs font-medium text-primary-dark underline underline-offset-4 hover:text-primary dark:text-primary"
                        >
                          Cambiar
                        </button>
                      </div>
                      <p className="mt-1.5 text-sm font-semibold text-ink">
                        {selectedAddress.alias} · {selectedAddress.destinatario}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                        {formatAddressSummary(selectedAddress)}
                      </p>
                    </div>
                  )}

                  {selectedShipping && (
                    <div className="rounded-control border border-line bg-sand/30 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                          Método de envío
                        </p>
                        <button
                          type="button"
                          onClick={() => setCurrentStep(1)}
                          className="text-xs font-medium text-primary-dark underline underline-offset-4 hover:text-primary dark:text-primary"
                        >
                          Cambiar
                        </button>
                      </div>
                      <div className="mt-1.5 flex items-baseline justify-between gap-2">
                        <p className="text-sm font-semibold text-ink">
                          {selectedShipping.nombre}
                        </p>
                        <span className="text-sm font-semibold text-ink tabular-nums">
                          {selectedShipping.costo <= 0
                            ? 'Gratis'
                            : formatCurrency(selectedShipping.costo)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        {formatEstimatedDays(selectedShipping.dias_estimados)}
                      </p>
                    </div>
                  )}

                  {selectedPayment && (
                    <div className="rounded-control border border-line bg-sand/30 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                          Método de pago
                        </p>
                        <button
                          type="button"
                          onClick={() => setCurrentStep(2)}
                          className="text-xs font-medium text-primary-dark underline underline-offset-4 hover:text-primary dark:text-primary"
                        >
                          Cambiar
                        </button>
                      </div>
                      <p className="mt-1.5 text-sm font-semibold text-ink">
                        {selectedPayment.nombre}
                      </p>
                      {selectedPayment.descripcion && (
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {selectedPayment.descripcion}
                        </p>
                      )}
                    </div>
                  )}

                  <ul className="divide-y divide-line rounded-control border border-line bg-canvas px-4">
                    {items.map((item) => (
                      <li
                        key={item.id_producto_color}
                        className="flex items-center justify-between gap-4 py-3 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-ink">
                            {item.nombre_producto}
                          </p>
                          <p className="mt-0.5 text-xs text-ink-muted">
                            {item.color ?? 'Color estándar'} · Talla{' '}
                            {item.talla ?? 'Única'} · Cantidad: {item.cantidad}
                          </p>
                        </div>
                        <span className="shrink-0 font-semibold text-ink tabular-nums">
                          {formatCurrency(item.precio * item.cantidad)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="rounded-control border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
                >
                  {error}
                </p>
              )}

              <form
                onSubmit={handleSubmit}
                noValidate
                className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4"
              >
                {isFirstStep ? (
                  <Link
                    to="/cart"
                    className={cn(
                      buttonBaseClasses,
                      buttonVariantClasses.ghost,
                      'h-10 px-4 text-sm',
                    )}
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Volver al carrito
                  </Link>
                ) : (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handlePreviousStep}
                    disabled={loading}
                    leftIcon={
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    }
                  >
                    Paso anterior
                  </Button>
                )}

                {isLastStep ? (
                  <Button
                    type="submit"
                    loading={loading}
                    leftIcon={
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    }
                  >
                    Confirmar compra
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={handleNextStep}
                    rightIcon={
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    }
                  >
                    Continuar a {CHECKOUT_STEPS[currentStep + 1].label}
                  </Button>
                )}
              </form>
            </CardContent>
          </Card>
        </div>

        <aside className="lg:sticky lg:top-6">
          <Card>
            <CardHeader>
              <CardTitle>Resumen de tu bolsa</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="divide-y divide-line">
                {items.map((item) => (
                  <li
                    key={item.id_producto_color}
                    className="flex items-start justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="line-clamp-1 font-medium text-ink">
                        {item.nombre_producto}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {item.color ?? 'Color'} / {item.talla ?? 'Única'} ×{' '}
                        {item.cantidad}
                      </p>
                    </div>
                    <span className="shrink-0 font-medium text-ink tabular-nums">
                      {formatCurrency(item.precio * item.cantidad)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="border-t border-line pt-4">
                <CouponField
                  items={items}
                  appliedCoupon={appliedCoupon}
                  onApplyCoupon={setAppliedCoupon}
                  onRemoveCoupon={() => setAppliedCoupon(null)}
                />
              </div>

              <div className="space-y-2 border-t border-line pt-4">
                <div className="flex items-center justify-between gap-4 text-sm">
                  <span className="text-ink-muted">
                    Subtotal ({count} {count === 1 ? 'artículo' : 'artículos'})
                  </span>
                  <span className="font-medium text-ink tabular-nums">
                    {formatCurrency(total)}
                  </span>
                </div>
                {appliedCoupon && (
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <span className="text-success">
                      Cupón ({appliedCoupon.cupon.codigo})
                    </span>
                    <span className="font-medium text-success tabular-nums">
                      -{formatCurrency(appliedCoupon.descuento)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-4 text-sm">
                  <span className="text-ink-muted">Envío</span>
                  <span className="font-medium text-ink tabular-nums">
                    {selectedShipping
                      ? selectedShipping.costo <= 0
                        ? 'Gratis'
                        : formatCurrency(selectedShipping.costo)
                      : 'Por definir'}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-4 border-t border-line pt-3">
                  <span className="font-display text-base font-semibold text-ink">
                    Total estimado
                  </span>
                  <Price
                    amount={Math.max(
                      0,
                      total -
                        (appliedCoupon?.descuento ?? 0) +
                        (selectedShipping?.costo ?? 0),
                    )}
                    size="lg"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}

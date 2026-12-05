import { Check } from 'lucide-react'
import { cn } from '../../utils/cn'

export interface StepItem {
  id: string
  label: string
  description?: string
}

export interface StepperProps {
  steps: StepItem[]
  currentStep: number
  onStepClick?: (index: number) => void
  className?: string
}

/**
 * Indicador de pasos para el flujo de checkout.
 */
export function Stepper({
  steps,
  currentStep,
  onStepClick,
  className,
}: StepperProps) {
  return (
    <nav aria-label="Progreso de compra" className={className}>
      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        {steps.map((step, index) => {
          const isCompleted = index < currentStep
          const isCurrent = index === currentStep
          const canClick = Boolean(onStepClick && isCompleted)

          const content = (
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors',
                  isCompleted && 'bg-olive text-cream',
                  isCurrent && 'bg-primary text-cream shadow-soft',
                  !isCompleted &&
                    !isCurrent &&
                    'border border-line bg-sand text-ink-muted',
                )}
              >
                {isCompleted ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : (
                  index + 1
                )}
              </span>
              <div className="min-w-0 text-left">
                <p
                  className={cn(
                    'truncate text-sm font-semibold',
                    isCurrent || isCompleted ? 'text-ink' : 'text-ink-muted',
                  )}
                >
                  {step.label}
                </p>
                {step.description && (
                  <p className="truncate text-xs text-ink-muted">
                    {step.description}
                  </p>
                )}
              </div>
            </div>
          )

          return (
            <li
              key={step.id}
              aria-current={isCurrent ? 'step' : undefined}
              className={cn(
                'rounded-control border px-3.5 py-2.5 transition-colors',
                isCurrent
                  ? 'border-primary/50 bg-cream shadow-soft'
                  : isCompleted
                    ? 'border-olive/30 bg-sand/50'
                    : 'border-line bg-cream/60',
              )}
            >
              {canClick ? (
                <button
                  type="button"
                  onClick={() => onStepClick?.(index)}
                  className="w-full text-left focus-visible:outline-none focus-visible:shadow-focus"
                >
                  {content}
                </button>
              ) : (
                content
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

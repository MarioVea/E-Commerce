import { cn } from '../../utils/cn'

export interface TabItem {
  id: string
  label: string
  count?: number
  disabled?: boolean
}

export interface TabsProps {
  items: TabItem[]
  value: string
  onChange: (id: string) => void
  className?: string
}

/**
 * Pestañas de navegación horizontales para secciones y filtros.
 */
export function Tabs({ items, value, onChange, className }: TabsProps) {
  return (
    <div
      role="tablist"
      className={cn(
        'inline-flex max-w-full flex-wrap items-center gap-1 rounded-control border border-line bg-sand/70 p-1',
        className,
      )}
    >
      {items.map((item) => {
        const isActive = item.id === value
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={item.disabled}
            onClick={() => onChange(item.id)}
            className={cn(
              'inline-flex items-center gap-2 rounded-[0.45rem] px-3.5 py-1.5 text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50',
              isActive
                ? 'bg-cream text-ink shadow-soft'
                : 'text-ink-muted hover:text-ink',
            )}
          >
            <span>{item.label}</span>
            {typeof item.count === 'number' && (
              <span
                className={cn(
                  'rounded-pill px-1.5 py-0.5 text-xs tabular-nums leading-none',
                  isActive
                    ? 'bg-primary/15 text-primary-dark dark:text-primary'
                    : 'bg-sand text-ink-muted',
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

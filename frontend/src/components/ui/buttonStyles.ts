export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

export const buttonBaseClasses =
  'inline-flex items-center justify-center gap-2 rounded-control font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:shadow-focus disabled:pointer-events-none disabled:opacity-50 select-none'

export const buttonVariantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-cream hover:bg-primary-dark shadow-soft',
  secondary: 'bg-sand text-ink border border-line hover:bg-line/50',
  ghost: 'bg-transparent text-ink hover:bg-sand/70',
  danger: 'bg-danger text-cream hover:bg-danger/90 shadow-soft',
}

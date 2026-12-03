export type FieldSize = 'sm' | 'md' | 'lg'

export const controlBaseClasses =
  'w-full rounded-control border border-line bg-cream text-ink placeholder:text-ink-muted transition-colors duration-150 focus:outline-none focus:border-primary focus:shadow-focus disabled:cursor-not-allowed disabled:bg-sand/60 disabled:opacity-60'

export const controlErrorClasses =
  'border-danger focus:border-danger focus:shadow-none focus:ring-2 focus:ring-danger/25'

export const controlSizeClasses: Record<FieldSize, string> = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-10 px-3.5 text-sm',
  lg: 'h-12 px-4 text-base',
}

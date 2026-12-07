import { cn } from '../../utils/cn'
import { SmartImage } from './SmartImage'

export type AvatarSize = 'sm' | 'md' | 'lg'

export interface AvatarProps {
  name?: string | null
  src?: string | null
  alt?: string
  size?: AvatarSize
  className?: string
}

const avatarSizes: Record<AvatarSize, string> = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
}

function getInitials(name?: string | null): string {
  if (!name) return 'U'
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

/**
 * Avatar circular con imagen o iniciales de respaldo.
 */
export function Avatar({
  name,
  src,
  alt,
  size = 'md',
  className,
}: AvatarProps) {
  const label = alt ?? name ?? 'Usuario'

  if (src) {
    return (
      <SmartImage
        src={src}
        alt={label}
        priority
        wrapperClassName={cn(
          'shrink-0 rounded-full border border-line bg-sand',
          avatarSizes[size],
          className,
        )}
        fallback={
          <span className="inline-flex h-full w-full items-center justify-center rounded-full bg-olive font-display font-semibold text-cream select-none">
            {getInitials(name)}
          </span>
        }
      />
    )
  }

  return (
    <span
      role="img"
      aria-label={label}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-olive font-display font-semibold text-cream select-none',
        avatarSizes[size],
        className,
      )}
    >
      {getInitials(name)}
    </span>
  )
}

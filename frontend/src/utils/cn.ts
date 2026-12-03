import { clsx, type ClassValue } from 'clsx'

/**
 * Compone clases CSS de forma segura combinando valores condicionales.
 */
export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs)
}

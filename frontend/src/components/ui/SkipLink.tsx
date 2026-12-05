/**
 * Enlace de salto para usuarios de teclado. Permanece oculto hasta recibir foco.
 */
export function SkipLink({ href = '#main-content' }: { href?: string }) {
  return (
    <a
      href={href}
      className="sr-only rounded-control bg-primary px-4 py-2.5 text-sm font-semibold text-cream shadow-elevated focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70]"
    >
      Saltar al contenido principal
    </a>
  )
}

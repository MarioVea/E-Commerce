import { supabaseAdmin } from '../config/supabase'
import { ApiError } from '../utils/http'

export interface TaxRate {
  id_impuesto: number
  nombre: string
  tasa: number
  pais: string
  region: string | null
}

const roundMoney = (value: number): number => Math.round(value * 100) / 100

export async function listActiveTaxes(): Promise<TaxRate[]> {
  const { data, error } = await supabaseAdmin
    .from('configuracion_impuesto')
    .select('id_impuesto, nombre, tasa, pais, region')
    .eq('activo', true)
    .order('id_impuesto')

  if (error) {
    throw new ApiError(500, 'No se pudo consultar la configuración de impuestos')
  }

  return ((data ?? []) as Array<Omit<TaxRate, 'tasa'> & { tasa: string | number }>).map(
    (tax) => ({ ...tax, tasa: Number(tax.tasa) }),
  )
}

export async function resolveTaxRate(
  pais?: string | null,
  region?: string | null,
): Promise<TaxRate | null> {
  const taxes = await listActiveTaxes()

  if (taxes.length === 0) return null

  const normalizedCountry = pais?.trim().toLowerCase()
  const normalizedRegion = region?.trim().toLowerCase()

  if (!normalizedCountry) {
    // No address/country: keep the general fallback for quotes.
    return taxes[0]
  }

  const sameCountry = taxes.filter(
    (tax) => tax.pais.trim().toLowerCase() === normalizedCountry,
  )

  if (normalizedRegion) {
    const regional = sameCountry.find(
      (tax) => tax.region?.trim().toLowerCase() === normalizedRegion,
    )
    if (regional) return regional
  }

  const general = sameCountry.find((tax) => !tax.region)
  if (general) return general

  if (sameCountry.length > 0) return sameCountry[0]

  // A known country without tax configuration must not inherit another country's tax.
  return null
}

export function calculateTax(base: number, tasa: number): number {
  if (base <= 0 || tasa <= 0) return 0
  return roundMoney((base * tasa) / 100)
}

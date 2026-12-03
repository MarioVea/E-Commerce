import 'dotenv/config'

function optional(name: string): string {
  return process.env[name] ?? ''
}

const corsOrigin = (process.env.CORS_ORIGIN ?? 'http://localhost:5152,http://localhost:8081')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 4000),
  supabaseUrl: optional('SUPABASE_URL'),
  supabaseAnonKey: optional('SUPABASE_ANON_KEY'),
  supabaseServiceRoleKey: optional('SUPABASE_SERVICE_ROLE_KEY'),
  supabaseProjectId: optional('SUPABASE_PROJECT_ID'),
  adminBootstrapSecret: optional('ADMIN_BOOTSTRAP_SECRET'),
  /** Requires the customer to confirm their email before the first login. */
  requireEmailConfirmation:
    (process.env.REQUIRE_EMAIL_CONFIRMATION ?? '').trim().toLowerCase() === 'true',
  frontendUrl: optional('FRONTEND_URL') || corsOrigin[0] || 'http://localhost:5152',
  corsOrigin,
}

export function isSupabaseConfigured(): boolean {
  return Boolean(env.supabaseUrl && env.supabaseAnonKey)
}

export function assertSupabaseConfigured(): void {
  if (!isSupabaseConfigured()) {
    throw new Error(
      'Supabase no está configurado. Completa SUPABASE_URL y SUPABASE_ANON_KEY en backend/.env',
    )
  }
}

import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  // Fail loudly in dev; the app cannot work without its Supabase project.
  console.error('VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY manquants (voir .env.example).')
}

/** Browser client: anon key + the signed-in user's session only. Never a service-role key. */
export const supabase = createClient(url ?? 'http://localhost:54321', anonKey ?? 'missing-anon-key', {
  auth: { persistSession: true, autoRefreshToken: true },
})

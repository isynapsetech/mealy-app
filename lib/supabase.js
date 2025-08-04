import { createClient } from '@supabase/supabase-js'
import { createServerClient } from '@supabase/ssr'

// Server-side Supabase client (for API routes)
export const createServerComponentClient = () => {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    }
  )
}

 
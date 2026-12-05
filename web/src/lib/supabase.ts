import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  {
    // PKCE: the code in the address only works in the browser that started the sign-in.
    auth: { detectSessionInUrl: false, flowType: 'pkce' },
    global: {
      headers: {
        'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY
      }
    }
  }
)

import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
const legacyAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const clientKey = publishableKey || legacyAnonKey;

export const isSupabaseConfigured = Boolean(url && clientKey);

export const supabase = isSupabaseConfigured
  ? createClient(url!, clientKey!, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function requireSupabase() {
  if (!supabase) {
    throw new Error('The live service is not connected yet. Please try again after setup.');
  }
  return supabase;
}

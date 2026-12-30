import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

/**
 * Frontend only ever uses the PUBLIC Supabase anon/publishable key.
 * NEVER put a service_role key or Google client secret in frontend code.
 */
export const isSupabaseConfigured = Boolean(
  supabaseUrl.trim() && supabaseAnonKey.trim()
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl.trim(), supabaseAnonKey.trim(), {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export async function startGoogleOAuth() {
  if (!supabase) {
    throw new Error(
      'Google Sign-In requires VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to be configured in your .env file.'
    );
  }
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
    },
  });
  if (error) {
    throw new Error(error.message || 'Unable to start Google Sign-In.');
  }
}

export async function readSupabaseAccessToken() {
  if (!supabase) {
    throw new Error('Supabase Auth is not configured.');
  }
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw new Error(error.message || 'Could not retrieve Google sign-in session.');
  }
  return data?.session?.access_token || null;
}

export async function signOutSupabase() {
  if (!supabase) return;
  await supabase.auth.signOut().catch(() => {});
}

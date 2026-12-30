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
        flowType: 'implicit',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

function clearOAuthUrlParams() {
  if (typeof window === 'undefined') return;
  const cleanUrl = `${window.location.origin}${window.location.pathname}`;
  if (window.location.hash || window.location.search) {
    window.history.replaceState(null, '', cleanUrl);
  }
}

function readOAuthParams() {
  if (typeof window === 'undefined') {
    return { hashParams: new URLSearchParams(), queryParams: new URLSearchParams() };
  }
  const rawHash = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : window.location.hash;
  return {
    hashParams: new URLSearchParams(rawHash),
    queryParams: new URLSearchParams(window.location.search),
  };
}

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

  // Snapshot URL params immediately before supabase-js clears them asynchronously
  const { hashParams, queryParams } = readOAuthParams();
  const oauthError =
    hashParams.get('error_description') ||
    queryParams.get('error_description') ||
    hashParams.get('error') ||
    queryParams.get('error');
  if (oauthError) {
    clearOAuthUrlParams();
    throw new Error(oauthError);
  }

  const hashAccessToken = hashParams.get('access_token');
  const hashRefreshToken = hashParams.get('refresh_token');
  const pkceCode = queryParams.get('code');

  // 1. Check whether supabase-js already initialized a valid session
  const { data, error } = await supabase.auth.getSession();
  if (!error && data?.session?.access_token) {
    clearOAuthUrlParams();
    return data.session.access_token;
  }

  // 2. Fallback for implicit flow fragment (#access_token=...) if getSession() returned empty
  if (hashAccessToken) {
    if (hashRefreshToken) {
      const { data: setData, error: setError } = await supabase.auth.setSession({
        access_token: hashAccessToken,
        refresh_token: hashRefreshToken,
      });
      clearOAuthUrlParams();
      if (!setError && setData?.session?.access_token) {
        return setData.session.access_token;
      }
      // Fall through so backend ES256 JWKS verification makes the authoritative decision
      return hashAccessToken;
    }
    clearOAuthUrlParams();
    return hashAccessToken;
  }

  // 3. Fallback for PKCE flow (?code=...) if returned instead of hash fragment
  if (pkceCode) {
    const { data: exData, error: exError } = await supabase.auth.exchangeCodeForSession(pkceCode);
    clearOAuthUrlParams();
    if (exError) {
      throw new Error(exError.message || 'Could not exchange Google authorization code.');
    }
    if (exData?.session?.access_token) {
      return exData.session.access_token;
    }
  }

  // 4. Briefly wait for async SIGNED_IN auth state event before failing
  const waitedToken = await new Promise((resolve) => {
    let settled = false;
    const finish = (tok) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      subscription?.unsubscribe();
      resolve(tok || null);
    };
    const timer = setTimeout(() => finish(null), 3000);
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session?.access_token) {
        finish(session.access_token);
      }
    });
    const subscription = listener?.subscription;
  });

  if (waitedToken) {
    clearOAuthUrlParams();
    return waitedToken;
  }

  if (error) {
    throw new Error(error.message || 'Could not retrieve Google sign-in session.');
  }
  return null;
}

export async function signOutSupabase() {
  if (!supabase) return;
  await supabase.auth.signOut().catch(() => {});
}

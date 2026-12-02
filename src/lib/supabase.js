import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://mhgjpamsazrqivzotutq.supabase.co';

export const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_gCXizeVEeksFJEPyzhSjSw_jNsYlfNl';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

const GOOGLE_TOKEN_KEY = 'meu_hub_google_token';

export function saveGoogleProviderToken(token) {
  if (!token) return;
  localStorage.setItem(
    GOOGLE_TOKEN_KEY,
    JSON.stringify({ token, savedAt: Date.now() })
  );
}

export function getGoogleProviderToken() {
  try {
    const raw = localStorage.getItem(GOOGLE_TOKEN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.token || null;
  } catch {
    return null;
  }
}

export function clearGoogleProviderToken() {
  localStorage.removeItem(GOOGLE_TOKEN_KEY);
}

export async function signInWithGoogleCalendar() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      scopes: 'https://www.googleapis.com/auth/calendar',
      queryParams: {
        access_type: 'offline',
        prompt: 'consent'
      },
      redirectTo: window.location.origin
    }
  });
  if (error) throw error;
}

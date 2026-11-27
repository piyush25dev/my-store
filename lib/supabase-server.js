import { createClient } from '@supabase/supabase-js';

/** Build a request-scoped Supabase client and verify the caller's access token. */
export async function getSupabaseForRequest(request) {
  const authorization = request.headers.get('authorization') || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';

  if (!token) {
    return { supabase: null, user: null, error: 'Authentication required' };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return { supabase: null, user: null, error: 'Supabase is not configured' };
  }

  const supabase = createClient(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) {
    return { supabase: null, user: null, error: 'Invalid or expired session' };
  }

  return { supabase, user: data.user, error: null };
}

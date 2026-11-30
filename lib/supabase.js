import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl) throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL");
if (!supabaseAnonKey) throw new Error("Missing NEXT_PUBLIC_SUPABASE_ANON_KEY");

/**
 * Browser / shared client. Persists the session in localStorage.
 * Never use this inside API routes to identify a user: on the server it has no
 * session, so use `getRequestContext` from `@/lib/server/auth` instead.
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Service-role client (bypasses RLS). Only ever non-null on the server because
 * SUPABASE_SERVICE_ROLE_KEY is not a NEXT_PUBLIC_ variable.
 */
export const supabaseAdmin = serviceRoleKey
  ? createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  : null;

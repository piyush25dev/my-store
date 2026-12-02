// Server-only helpers for API routes.
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export class HttpError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

/** A stateless client (no session is ever stored on the server). */
export function createStatelessClient(headers) {
  return createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
    ...(headers ? { global: { headers } } : {}),
  });
}

/**
 * Resolve the caller from the `Authorization: Bearer <jwt>` header.
 * Returns { user, supabase } where `supabase` acts as that user (RLS applies).
 * Throws HttpError(401) when the token is missing or invalid.
 */
export async function getRequestContext(request) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    throw new HttpError("Missing or invalid authorization header", 401);
  }
  const token = authHeader.slice(7).trim();
  const supabase = createStatelessClient({ Authorization: `Bearer ${token}` });
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);
  if (error || !user) throw new HttpError("Unauthorized: invalid or expired token", 401);

  // A suspended account must not be able to act, even with a still-valid token
  const { data: profile } = await supabase
    .from("profiles")
    .select("preferences")
    .eq("id", user.id)
    .maybeSingle();
  if (profile?.preferences?.suspended) {
    throw new HttpError("Your account has been suspended. Please contact support.", 403);
  }

  return { user, supabase, token };
}

/** Standard JSON error response for caught errors. */
export function errorResponse(error, fallback = "Something went wrong") {
  const status = error?.status && Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500) console.error(error);
  const expose = status < 500 || process.env.NODE_ENV !== "production";
  return Response.json(
    { error: expose ? error.message || fallback : fallback },
    { status },
  );
}

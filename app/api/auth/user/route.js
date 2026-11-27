import { getSupabaseForRequest } from "@/lib/supabase-server";

export async function GET(request) {
  try {
    const { user, error } = await getSupabaseForRequest(request);
    if (!user) return Response.json({ error: error || 'Unauthorized' }, { status: 401 });
    return Response.json({ success: true, user });
  } catch (error) {
    console.error('Get user error:', error);
    return Response.json({ error: 'Unable to retrieve user' }, { status: 500 });
  }
}

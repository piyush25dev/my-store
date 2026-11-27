import { getSupabaseForRequest } from "@/lib/supabase-server";

export async function POST(request) {
  try {
    const { supabase, user, error } = await getSupabaseForRequest(request);
    if (!user || !supabase) return Response.json({ error: error || 'Unauthorized' }, { status: 401 });
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) throw signOutError;
    return Response.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    return Response.json({ error: 'Unable to log out' }, { status: 500 });
  }
}

// Sessions live in the browser (Supabase JS client + localStorage), so signing
// out is done client-side with `supabase.auth.signOut()`. This endpoint exists
// only for API clients and never touches shared server state.
export async function POST() {
  return Response.json({ success: true, message: "Logged out successfully" });
}

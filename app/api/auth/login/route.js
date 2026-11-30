import { createStatelessClient } from "@/lib/server/auth";

export async function POST(request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return Response.json({ error: "Email and password required" }, { status: 400 });
    }

    // Fresh, stateless client per request: a shared client would keep one
    // user's session in memory and leak it to other requests.
    const supabase = createStatelessClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;

    return Response.json({ success: true, session: data.session, user: data.user });
  } catch (error) {
    return Response.json({ error: error.message || "Login failed" }, { status: 401 });
  }
}

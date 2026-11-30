// app/api/orders/[id]/route.js
import { getRequestContext, errorResponse, HttpError } from "@/lib/server/auth";

export async function GET(request, { params }) {
  try {
    const { user, supabase } = await getRequestContext(request);
    const { id } = await params;

    const { data, error } = await supabase
      .from("orders")
      .select(`*, order_items ( *, products ( id, name, type, slug, creator:profiles!creator_id ( business_name, display_name ) ) )`)
      .eq("id", id)
      .eq("user_id", user.id) // never rely on RLS alone
      .maybeSingle();

    if (error) throw error;
    if (!data) throw new HttpError("Order not found", 404);

    return Response.json({ success: true, order: data });
  } catch (error) {
    return errorResponse(error, "Failed to fetch order");
  }
}

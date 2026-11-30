import { getRequestContext, errorResponse, HttpError } from "@/lib/server/auth";

export async function PATCH(request, { params }) {
  try {
    const { user, supabase } = await getRequestContext(request);
    const { id } = await params;
    const { quantity } = await request.json();
    const qty = Number.parseInt(quantity, 10);
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) {
      throw new HttpError("Quantity must be between 1 and 99", 400);
    }

    const { data, error } = await supabase
      .from("cart_items")
      .update({ quantity: qty })
      .eq("id", id)
      .eq("user_id", user.id)
      .select()
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new HttpError("Cart item not found", 404);

    return Response.json({ success: true, item: data });
  } catch (error) {
    return errorResponse(error, "Failed to update cart item");
  }
}

export async function DELETE(request, { params }) {
  try {
    const { user, supabase } = await getRequestContext(request);
    const { id } = await params;

    const { error } = await supabase
      .from("cart_items")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) throw error;

    return Response.json({ success: true, message: "Item removed from cart" });
  } catch (error) {
    return errorResponse(error, "Failed to remove cart item");
  }
}

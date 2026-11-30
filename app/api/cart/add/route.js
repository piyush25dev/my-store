import { getRequestContext, errorResponse, HttpError } from "@/lib/server/auth";

export async function POST(request) {
  try {
    const { user, supabase } = await getRequestContext(request);

    const { productId, quantity = 1, variantId = null } = await request.json();
    const qty = Number.parseInt(quantity, 10);

    if (!productId || !Number.isInteger(qty) || qty < 1 || qty > 99) {
      throw new HttpError("Invalid product or quantity", 400);
    }

    const { data: product } = await supabase
      .from("products")
      .select("id")
      .eq("id", productId)
      .eq("status", "published")
      .maybeSingle();
    if (!product) throw new HttpError("Product not found", 404);

    // `.eq(col, null)` never matches NULL in PostgREST, so use `.is` for that case.
    let existingQuery = supabase
      .from("cart_items")
      .select("id, quantity")
      .eq("user_id", user.id)
      .eq("product_id", productId);
    existingQuery = variantId
      ? existingQuery.eq("variant_id", variantId)
      : existingQuery.is("variant_id", null);
    const { data: existing } = await existingQuery.maybeSingle();

    if (existing) {
      const { data, error } = await supabase
        .from("cart_items")
        .update({ quantity: Math.min(existing.quantity + qty, 99) })
        .eq("id", existing.id)
        .select()
        .single();
      if (error) throw error;
      return Response.json({ success: true, item: data, message: "Cart updated" });
    }

    const { data, error } = await supabase
      .from("cart_items")
      .insert({ user_id: user.id, product_id: productId, variant_id: variantId, quantity: qty })
      .select()
      .single();
    if (error) throw error;

    return Response.json({ success: true, item: data, message: "Added to cart" });
  } catch (error) {
    return errorResponse(error, "Failed to add to cart");
  }
}

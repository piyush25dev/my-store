import { getRequestContext, errorResponse } from "@/lib/server/auth";

export async function GET(request) {
  try {
    const { user, supabase } = await getRequestContext(request);

    const { data: cartItems, error } = await supabase
      .from("cart_items")
      .select(
        `
        id,
        product_id,
        quantity,
        variant_id,
        products ( id, name, price, slug, type ),
        product_variants ( id, label, price_modifier )
      `,
      )
      .eq("user_id", user.id);

    if (error) throw error;

    const total = (cartItems || []).reduce((sum, item) => {
      const unit = (item.products?.price || 0) + (item.product_variants?.price_modifier || 0);
      return sum + unit * item.quantity;
    }, 0);

    return Response.json({
      success: true,
      cart: cartItems || [],
      total,
      itemCount: (cartItems || []).reduce((n, i) => n + i.quantity, 0),
    });
  } catch (error) {
    return errorResponse(error, "Failed to load cart");
  }
}

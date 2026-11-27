import { getSupabaseForRequest } from "@/lib/supabase-server";

export async function DELETE(request, { params }) {
  try {
    const { supabase, user, error: authError } = await getSupabaseForRequest(request);
    if (!user) return Response.json({ error: authError || 'Unauthorized' }, { status: 401 });
 
    const { id } = await params;
 
    const { error } = await supabase
      .from('cart_items')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);
 
    if (error) throw error;
 
    return Response.json({ 
      success: true,
      message: 'Item removed from cart'
    });
  } catch (error) {
    console.error('Delete from cart error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
export async function PATCH(request, { params }) {
  try {
    const { supabase, user, error: authError } = await getSupabaseForRequest(request);
    if (!user) return Response.json({ error: authError || 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const body = await request.json();
    const quantity = Number(body.quantity);
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 99) {
      return Response.json({ error: 'Quantity must be between 1 and 99' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('cart_items')
      .update({ quantity })
      .eq('id', id)
      .eq('user_id', user.id)
      .select('id, product_id, variant_id, quantity')
      .maybeSingle();

    if (error) throw error;
    if (!data) return Response.json({ error: 'Cart item not found' }, { status: 404 });
    return Response.json({ success: true, item: data });
  } catch (error) {
    console.error('Update cart item error:', error);
    return Response.json({ error: 'Unable to update cart item' }, { status: 500 });
  }
}

import { getSupabaseForRequest } from "@/lib/supabase-server";

export async function POST(request) {
  try {
    const { supabase, user, error: authError } = await getSupabaseForRequest(request);
    if (!user) return Response.json({ error: authError || 'Unauthorized' }, { status: 401 });
 
    const { productId, quantity = 1, variantId = null } = await request.json();
 
    if (!productId || !Number.isSafeInteger(Number(quantity)) || Number(quantity) < 1 || Number(quantity) > 99) {
      return Response.json(
        { error: 'Invalid product or quantity' },
        { status: 400 }
      );
    }
 
    // Check if product exists
    const { data: product } = await supabase
      .from('products')
      .select('id')
      .eq('id', productId)
      .single();
 
    if (!product) {
      return Response.json({ error: 'Product not found' }, { status: 404 });
    }
 
    // Check if item already in cart
    let existingQuery = supabase
      .from('cart_items')
      .select('*')
      .eq('user_id', user.id)
      .eq('product_id', productId);
    existingQuery = variantId
      ? existingQuery.eq('variant_id', variantId)
      : existingQuery.is('variant_id', null);
    const { data: existing, error: existingError } = await existingQuery.maybeSingle();
    if (existingError) throw existingError;
 
    if (existing) {
      if (existing.quantity + Number(quantity) > 99) {
        return Response.json({ error: 'A maximum of 99 units is allowed per item' }, { status: 400 });
      }
      // Update quantity
      const { data, error } = await supabase
        .from('cart_items')
        .update({ quantity: existing.quantity + Number(quantity) })
        .eq('id', existing.id)
        .select();
 
      if (error) throw error;
      return Response.json({ 
        success: true, 
        item: data[0],
        message: 'Cart updated'
      });
    }
 
    // Add new item
    const { data, error } = await supabase
      .from('cart_items')
      .insert([{
        user_id: user.id,
        product_id: productId,
        variant_id: variantId,
        quantity: Number(quantity),
      }])
      .select();
 
    if (error) throw error;
 
    return Response.json({ 
      success: true, 
      item: data[0],
      message: 'Added to cart'
    });
  } catch (error) {
    console.error('Add to cart error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
import { getAccessToken } from '@/lib/utils/getAccessToken';

async function authHeaders(json = false) {
  const token = await getAccessToken();
  return { ...(json ? { 'Content-Type': 'application/json' } : {}), Authorization: `Bearer ${token}` };
}

export async function getCart() {
  const response = await fetch('/api/cart', { headers: await authHeaders() });
  const data = await response.json();
 
  if (response.status === 401) return { cart: [], total: 0, itemCount: 0 };
  if (!response.ok) throw new Error(data.error);
 
  return data;
}
 
export async function addToCart(productId, quantity = 1, variantId = null) {
  const response = await fetch('/api/cart/add', {
    method: 'POST',
    headers: await authHeaders(true),
    body: JSON.stringify({ productId, quantity, variantId }),
  });
 
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
 
  return data;
}
 
export async function removeFromCart(cartItemId) {
  const response = await fetch(`/api/cart/${cartItemId}`, {
    method: 'DELETE',
    headers: await authHeaders(),
  });
 
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
 
  return data;
}
 
export async function updateCartQuantity(cartItemId, quantity) {
  const response = await fetch(`/api/cart/${cartItemId}`, {
    method: 'PATCH',
    headers: await authHeaders(true),
    body: JSON.stringify({ quantity }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Unable to update cart quantity');
  return data;
}

export async function clearCart() {
  const cart = await getCart();
  for (const item of cart.cart) {
    await removeFromCart(item.id);
  }
}
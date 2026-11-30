// lib/api/wishlist.js
import { getAccessToken } from "@/lib/utils/getAccessToken";

async function authHeaders() {
  const token = await getAccessToken();
  return { Authorization: `Bearer ${token}` };
}

async function parse(response) {
  let data = null;
  try {
    data = await response.json();
  } catch {
    /* empty body */
  }
  if (!response.ok) throw new Error(data?.error || `Request failed (${response.status})`);
  return data;
}

export async function getWishlist() {
  const response = await fetch("/api/wishlist", { headers: await authHeaders() });
  const data = await parse(response);
  return data.wishlist || [];
}

export async function addToWishlist(productId) {
  const response = await fetch("/api/wishlist/add", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(await authHeaders()) },
    body: JSON.stringify({ productId }),
  });
  const data = await parse(response);
  return data.item;
}

export async function removeFromWishlist(wishlistId) {
  const response = await fetch(`/api/wishlist/${wishlistId}`, {
    method: "DELETE",
    headers: await authHeaders(),
  });
  return parse(response);
}

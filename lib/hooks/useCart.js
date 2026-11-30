"use client";

// Shared cart store.
//
// The cart is the signed-in user's open "pending / unpaid" order. All components
// that call useCart() share ONE state, so the navbar badge, the product page and
// the cart page always agree (previously each hook instance kept its own copy).
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";
import { calculateTotals, CURRENCY } from "@/lib/pricing";
import { onSessionChange } from "@/lib/hooks/useSession";
import { isOpenCart } from "@/lib/orders";

const MAX_QTY = 99;

const EMPTY = {
  cart: [],
  order: null,
  total: 0, // subtotal in paise (kept for backwards compatibility)
  itemCount: 0,
  totals: calculateTotals([]),
  loading: true,
  error: null,
};

let state = EMPTY;
let started = false;
const listeners = new Set();

function setState(patch) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function newOrderNumber() {
  return `ORD-${Date.now().toString().slice(-8)}${Math.floor(Math.random() * 90 + 10)}`;
}

async function currentUser() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.user ?? null;
}

// Newest open cart (pending, unpaid, never checked out) for this user, or null.
async function findOpenCart(userId) {
  const { data, error } = await supabase
    .from("orders")
    .select("id, subtotal, total_amount, tax_amount, currency, status, payment_status, shipping_address")
    .eq("user_id", userId)
    .eq("status", "pending")
    .eq("payment_status", "unpaid")
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw error;
  return (data || []).find(isOpenCart) || null;
}

// Find the open cart order for this user, or create it.
async function getOrCreatePendingOrder(user) {
  const existing = await findOpenCart(user.id);
  if (existing) return existing;

  const { data: created, error: createError } = await supabase
    .from("orders")
    .insert({
      user_id: user.id,
      email: user.email || "",
      customer_name: user.user_metadata?.full_name || "",
      order_number: newOrderNumber(),
      status: "pending",
      payment_status: "unpaid",
      shipping_status: "pending",
      currency: CURRENCY,
      subtotal: 0,
      total_amount: 0,
      tax_amount: 0,
      shipping_amount: 0,
      discount_amount: 0,
    })
    .select("id, subtotal, total_amount")
    .single();
  if (createError) throw createError;
  return created;
}

// Recompute and store totals with the shared pricing rules.
async function recalcOrderTotals(orderId) {
  const { data: items, error } = await supabase
    .from("order_items")
    .select("unit_price, quantity, products ( type )")
    .eq("order_id", orderId);
  if (error) throw error;

  const t = calculateTotals(
    (items || []).map((i) => ({
      unit_price: i.unit_price,
      quantity: i.quantity,
      type: i.products?.type,
    })),
  );

  const { error: updateError } = await supabase
    .from("orders")
    .update({
      subtotal: t.subtotal,
      tax_amount: t.tax,
      shipping_amount: t.shipping,
      total_amount: t.total,
      updated_at: new Date().toISOString(),
    })
    .eq("id", orderId);
  if (updateError) throw updateError;
}

async function load({ silent = false } = {}) {
  try {
    if (!silent) setState({ loading: true, error: null });

    const user = await currentUser();
    if (!user) {
      setState({ ...EMPTY, loading: false });
      return;
    }

    const pendingOrder = await findOpenCart(user.id);

    if (!pendingOrder) {
      setState({ ...EMPTY, loading: false });
      return;
    }

    const { data: items, error: itemsError } = await supabase
      .from("order_items")
      .select(
        `
        id, order_id, product_id, variant_id, product_name, variant_label,
        unit_price, quantity, line_total, discount_amount,
        products (
          id, name, slug, type, price, stock_quantity,
          product_images ( image_url, alt_text, is_primary, display_order )
        )
      `,
      )
      .eq("order_id", pendingOrder.id)
      .order("created_at", { ascending: true });
    if (itemsError) throw itemsError;

    const rows = items || [];
    const totals = calculateTotals(
      rows.map((i) => ({
        unit_price: i.unit_price,
        quantity: i.quantity,
        type: i.products?.type,
      })),
    );

    setState({
      cart: rows,
      order: pendingOrder,
      total: totals.subtotal,
      totals,
      itemCount: rows.reduce((n, i) => n + (i.quantity || 0), 0),
      loading: false,
      error: null,
    });
  } catch (err) {
    console.error("Cart load error:", err.message);
    setState({ ...EMPTY, loading: false, error: err.message || "Failed to load cart" });
  }
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  load();
  // Reload when someone signs in / out (the navbar lives across page navigations)
  onSessionChange(() => load());
}

function subscribe(listener) {
  start();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// ── mutations ────────────────────────────────────────────────────────────────

async function addItem(product, quantity = 1, variantId = null, variantLabel = null) {
  try {
    const user = await currentUser();
    if (!user) throw new Error("Please log in to add items to your cart");

    const qty = Math.max(1, Math.min(MAX_QTY, Number.parseInt(quantity, 10) || 1));
    const order = await getOrCreatePendingOrder(user);

    // Price = base + selected variant modifier (prices are re-checked on the server at checkout)
    const variant = variantId
      ? product.product_variants?.find((v) => v.id === variantId)
      : null;
    const unitPrice = (product.price || 0) + (variant?.price_modifier || 0);
    const label = variantLabel ?? variant?.label ?? null;

    // `.eq(col, null)` never matches NULL rows in PostgREST – use `.is` instead.
    let existingQuery = supabase
      .from("order_items")
      .select("id, quantity")
      .eq("order_id", order.id)
      .eq("product_id", product.id);
    existingQuery = variantId
      ? existingQuery.eq("variant_id", variantId)
      : existingQuery.is("variant_id", null);
    const { data: existing, error: existingError } = await existingQuery.maybeSingle();
    if (existingError) throw existingError;

    if (existing) {
      const newQty = Math.min(existing.quantity + qty, MAX_QTY);
      const { error } = await supabase
        .from("order_items")
        .update({ quantity: newQty, unit_price: unitPrice, line_total: unitPrice * newQty })
        .eq("id", existing.id);
      if (error) throw error;
    } else {
      const { error } = await supabase.from("order_items").insert({
        order_id: order.id,
        product_id: product.id,
        variant_id: variantId,
        product_name: product.name,
        variant_label: label,
        unit_price: unitPrice,
        quantity: qty,
        line_total: unitPrice * qty,
        discount_amount: 0,
        tax_amount: 0,
      });
      if (error) throw error;
    }

    await recalcOrderTotals(order.id);
    await load({ silent: true });
  } catch (err) {
    console.error("Add to cart error:", err);
    setState({ error: err.message || "Failed to add item" });
    throw err;
  }
}

async function removeItem(orderItemId) {
  try {
    const { data: item, error: getError } = await supabase
      .from("order_items")
      .select("order_id")
      .eq("id", orderItemId)
      .single();
    if (getError) throw getError;

    const { error } = await supabase.from("order_items").delete().eq("id", orderItemId);
    if (error) throw error;

    await recalcOrderTotals(item.order_id);
    await load({ silent: true });
  } catch (err) {
    console.error("Remove from cart error:", err);
    setState({ error: err.message || "Failed to remove item" });
    throw err;
  }
}

async function setQuantity(orderItemId, quantity) {
  try {
    const qty = Number.parseInt(quantity, 10);
    if (!Number.isInteger(qty) || qty < 1) throw new Error("Quantity must be at least 1");
    if (qty > MAX_QTY) throw new Error(`You can order up to ${MAX_QTY} of an item`);

    const { data: item, error: getError } = await supabase
      .from("order_items")
      .select("order_id, unit_price")
      .eq("id", orderItemId)
      .single();
    if (getError) throw getError;

    const { error } = await supabase
      .from("order_items")
      .update({ quantity: qty, line_total: item.unit_price * qty })
      .eq("id", orderItemId);
    if (error) throw error;

    await recalcOrderTotals(item.order_id);
    await load({ silent: true });
  } catch (err) {
    console.error("Update quantity error:", err);
    setState({ error: err.message || "Failed to update quantity" });
    throw err;
  }
}

async function clearCart() {
  try {
    const orderId = state.order?.id;
    if (!orderId) return;
    const { error } = await supabase.from("order_items").delete().eq("order_id", orderId);
    if (error) throw error;
    await recalcOrderTotals(orderId);
    await load({ silent: true });
  } catch (err) {
    console.error("Clear cart error:", err);
    setState({ error: err.message || "Failed to clear cart" });
    throw err;
  }
}

// ── hook ─────────────────────────────────────────────────────────────────────

export function useCart() {
  const s = useSyncExternalStore(subscribe, () => state, () => EMPTY);
  const reload = useCallback(() => load(), []);

  useEffect(() => {
    start();
  }, []);

  return {
    cart: s.cart,
    order: s.order,
    total: s.total,
    totals: s.totals,
    itemCount: s.itemCount,
    loading: s.loading,
    error: s.error,
    add: addItem,
    remove: removeItem,
    updateQuantity: setQuantity,
    clear: clearCart,
    reload,
  };
}

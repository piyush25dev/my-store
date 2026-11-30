// app/api/orders/route.js
//
// GET  – list the signed-in user's orders
// POST – place an order.
//
// Security: prices are NEVER taken from the client. Every unit price is read
// from the database (product price + variant price_modifier) and totals are
// recomputed here with the shared pricing module.
import { getRequestContext, errorResponse, HttpError } from "@/lib/server/auth";
import { calculateTotals, CURRENCY } from "@/lib/pricing";
import { isOpenCart } from "@/lib/orders";

const ALLOWED_PAYMENT_METHODS = ["card", "upi", "netbanking", "wallet", "cod"];
const MAX_QTY = 99;

function newOrderNumber() {
  const rand = Math.floor(Math.random() * 36 ** 2)
    .toString(36)
    .toUpperCase()
    .padStart(2, "0");
  return `ORD-${Date.now().toString().slice(-8)}${rand}`;
}

export async function GET(request) {
  try {
    const { user, supabase } = await getRequestContext(request);

    const { data, error } = await supabase
      .from("orders")
      .select(`*, order_items ( *, products ( id, name, type, slug, creator:profiles!creator_id ( business_name, display_name ) ) )`)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) throw error;
    // the open cart is not a placed order
    return Response.json({ success: true, orders: (data || []).filter((o) => !isOpenCart(o) && (o.order_items?.length ?? 0) > 0) });
  } catch (error) {
    return errorResponse(error, "Failed to fetch orders");
  }
}

export async function POST(request) {
  try {
    const { user, supabase } = await getRequestContext(request);

    let body;
    try {
      body = await request.json();
    } catch {
      throw new HttpError("Invalid JSON body", 400);
    }
    const { cartOrderId = null, shippingAddress = {}, paymentInfo = {} } = body;

    // ── 1. What is being bought? ────────────────────────────────────────────
    let requested; // [{ rowId?, product_id, variant_id, quantity }]

    if (cartOrderId) {
      const { data: cartOrder } = await supabase
        .from("orders")
        .select("id, status, payment_status, shipping_address")
        .eq("id", cartOrderId)
        .eq("user_id", user.id)
        .eq("status", "pending")
        .eq("payment_status", "unpaid")
        .maybeSingle();
      if (!cartOrder || !isOpenCart(cartOrder)) {
        throw new HttpError("Your cart could not be found. Please refresh.", 409);
      }

      const { data: rows, error: rowsError } = await supabase
        .from("order_items")
        .select("id, product_id, variant_id, quantity")
        .eq("order_id", cartOrderId);
      if (rowsError) throw rowsError;
      requested = (rows || []).map((r) => ({
        rowId: r.id,
        product_id: r.product_id,
        variant_id: r.variant_id || null,
        quantity: r.quantity,
      }));
    } else {
      requested = (Array.isArray(body.items) ? body.items : []).map((i) => ({
        product_id: i.product_id,
        variant_id: i.variant_id || null,
        quantity: Number.parseInt(i.quantity ?? 1, 10),
      }));
    }

    if (requested.length === 0) throw new HttpError("No items in order", 400);
    for (const r of requested) {
      if (!r.product_id || !Number.isInteger(r.quantity) || r.quantity < 1 || r.quantity > MAX_QTY) {
        throw new HttpError("Invalid item or quantity", 400);
      }
    }

    // ── 2. Contact / shipping details ───────────────────────────────────────
    const method = String(paymentInfo.method || "card").toLowerCase();
    if (!ALLOWED_PAYMENT_METHODS.includes(method)) {
      throw new HttpError("Unsupported payment method", 400);
    }
    if (!shippingAddress?.name || !shippingAddress?.email) {
      throw new HttpError("Name and email are required", 400);
    }

    // ── 3. Price everything from the database ───────────────────────────────
    const productIds = [...new Set(requested.map((r) => r.product_id))];
    const { data: products, error: productsError } = await supabase
      .from("products")
      .select("id, name, price, type, status, stock_quantity")
      .in("id", productIds);
    if (productsError) throw productsError;
    const productMap = new Map((products || []).map((p) => [p.id, p]));

    const variantIds = [...new Set(requested.map((r) => r.variant_id).filter(Boolean))];
    let variantMap = new Map();
    if (variantIds.length) {
      const { data: variants, error: variantsError } = await supabase
        .from("product_variants")
        .select("id, product_id, label, price_modifier, stock_quantity")
        .in("id", variantIds);
      if (variantsError) throw variantsError;
      variantMap = new Map((variants || []).map((v) => [v.id, v]));
    }

    // Quantity per product across all rows, to check stock correctly
    const qtyByProduct = new Map();
    const lines = requested.map((r) => {
      const product = productMap.get(r.product_id);
      if (!product || product.status !== "published") {
        throw new HttpError("One of the items is no longer available", 409);
      }
      const variant = r.variant_id ? variantMap.get(r.variant_id) : null;
      if (r.variant_id && (!variant || variant.product_id !== product.id)) {
        throw new HttpError(`Invalid option selected for ${product.name}`, 400);
      }
      qtyByProduct.set(product.id, (qtyByProduct.get(product.id) || 0) + r.quantity);

      const unit_price = product.price + (variant?.price_modifier || 0);
      if (!Number.isFinite(unit_price) || unit_price <= 0) {
        throw new HttpError(`${product.name} has an invalid price`, 400);
      }
      return {
        ...r,
        type: product.type,
        product_name: product.name,
        variant_label: variant?.label || null,
        unit_price,
        line_total: unit_price * r.quantity,
        tax_amount: Math.round(unit_price * r.quantity * 0.18),
      };
    });

    for (const [pid, qty] of qtyByProduct) {
      const p = productMap.get(pid);
      if (p.type === "physical" && Number(p.stock_quantity) < qty) {
        throw new HttpError(`Only ${Math.max(Number(p.stock_quantity) || 0, 0)} of ${p.name} left in stock`, 409);
      }
    }

    const totals = calculateTotals(lines);
    const now = new Date().toISOString();

    const orderFields = {
      order_number: newOrderNumber(),
      email: user.email || shippingAddress.email,
      customer_name: shippingAddress.name,
      status: "processing",
      payment_status: "unpaid",
      payment_method: method,
      shipping_status: "pending",
      currency: CURRENCY,
      subtotal: totals.subtotal,
      tax_amount: totals.tax,
      shipping_amount: totals.shipping,
      discount_amount: 0,
      total_amount: totals.total,
      shipping_address: shippingAddress,
      billing_address: shippingAddress,
      // "Placed on" must be the checkout moment. A converted cart keeps its old
      // created_at otherwise, which is when the first item was added.
      created_at: now,
      updated_at: now,
    };

    // ── 4a. Convert the user's cart into the placed order ────────────────────
    let order;
    if (cartOrderId) {
      for (const line of lines) {
        const { error } = await supabase
          .from("order_items")
          .update({
            product_name: line.product_name,
            variant_label: line.variant_label,
            unit_price: line.unit_price,
            line_total: line.line_total,
            tax_amount: line.tax_amount,
          })
          .eq("id", line.rowId);
        if (error) throw error;
      }
      const { data, error } = await supabase
        .from("orders")
        .update(orderFields)
        .eq("id", cartOrderId)
        .eq("user_id", user.id)
        .select()
        .single();
      if (error) throw error;
      order = data;
    } else {
      // ── 4b. Direct order (no cart) ─────────────────────────────────────────
      const { data, error } = await supabase
        .from("orders")
        .insert({ ...orderFields, user_id: user.id })
        .select()
        .single();
      if (error) throw error;
      order = data;

      const { error: itemsError } = await supabase.from("order_items").insert(
        lines.map((l) => ({
          order_id: order.id,
          product_id: l.product_id,
          variant_id: l.variant_id,
          product_name: l.product_name,
          variant_label: l.variant_label,
          unit_price: l.unit_price,
          quantity: l.quantity,
          line_total: l.line_total,
          tax_amount: l.tax_amount,
          discount_amount: 0,
          created_at: now,
        })),
      );
      if (itemsError) {
        // don't leave an empty order behind
        await supabase.from("orders").delete().eq("id", order.id).eq("user_id", user.id);
        throw itemsError;
      }
    }

    return Response.json({
      success: true,
      message: "Order placed successfully",
      order: {
        id: order.id,
        order_number: order.order_number,
        status: order.status,
        subtotal: order.subtotal,
        tax_amount: order.tax_amount,
        shipping_amount: order.shipping_amount,
        total_amount: order.total_amount,
      },
    });
  } catch (error) {
    return errorResponse(error, "Failed to place order");
  }
}

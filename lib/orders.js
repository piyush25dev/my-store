// Shared helpers for showing orders (customer dashboard, invoices).
// All money values are in paise.

export const STATUS_META = {
  pending: { label: "Pending", tone: "bg-yellow-100 text-yellow-800", group: "active" },
  processing: { label: "Processing", tone: "bg-amber-100 text-amber-800", group: "active" },
  confirmed: { label: "Confirmed", tone: "bg-sky-100 text-sky-800", group: "active" },
  shipped: { label: "Shipped", tone: "bg-blue-100 text-blue-800", group: "active" },
  in_transit: { label: "In transit", tone: "bg-blue-100 text-blue-800", group: "active" },
  delivered: { label: "Delivered", tone: "bg-green-100 text-green-800", group: "done" },
  completed: { label: "Completed", tone: "bg-green-100 text-green-800", group: "done" },
  cancelled: { label: "Cancelled", tone: "bg-red-100 text-red-800", group: "closed" },
  refunded: { label: "Refunded", tone: "bg-rose-100 text-rose-800", group: "closed" },
};

export function statusKey(status) {
  return String(status || "pending").toLowerCase().replace(/\s+/g, "_");
}

export function statusMeta(status) {
  const key = statusKey(status);
  return (
    STATUS_META[key] || {
      label: key.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()),
      tone: "bg-stone-100 text-stone-800",
      group: "active",
    }
  );
}

export const PAYMENT_LABELS = {
  card: "Credit / Debit card",
  upi: "UPI",
  netbanking: "Net banking",
  wallet: "Wallet",
  cod: "Cash on delivery",
};

export const paymentLabel = (m) => PAYMENT_LABELS[m] || (m ? String(m) : "—");

export const formatDate = (iso, withTime = false) =>
  iso
    ? new Date(iso).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
      })
    : "—";

/** Lines of a stored shipping address object, skipping blanks. */
export function addressLines(a) {
  if (!a || typeof a !== "object") return [];
  return [
    a.name,
    a.address,
    [a.city, a.state].filter(Boolean).join(", "),
    [a.pincode, a.country].filter(Boolean).join(" "),
    a.phone ? `Phone: ${a.phone}` : null,
    a.email,
  ].filter((l) => l && String(l).trim());
}

/** Short title for an order: first item, plus a count of the rest. */
export function orderTitle(order) {
  const items = order.order_items || [];
  if (!items.length) return "Order";
  const first = items[0].product_name || items[0].products?.name || "Product";
  return items.length > 1 ? `${first} +${items.length - 1} more` : first;
}

export const orderNumber = (o) => o.order_number || String(o.id).slice(0, 8).toUpperCase();

/**
 * The open cart is a pending, unpaid order that has never been checked out.
 * Checked-out orders always carry a shipping address (older ones were also left
 * "pending/unpaid"), so the address is what tells a real cart from a placed order.
 */
export function isOpenCart(order) {
  if (!order) return false;
  const a = order.shipping_address;
  const hasAddress = Boolean(a && typeof a === "object" && (a.name || a.address || a.email));
  return order.status === "pending" && order.payment_status === "unpaid" && !hasAddress;
}

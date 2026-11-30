// Single source of truth for money maths.
// All amounts are stored and passed around in the smallest currency unit
// (paise for INR). Only format at the very edge, in the UI.

export const CURRENCY = "INR";
export const TAX_RATE = 0.18; // 18% GST
export const FREE_SHIPPING_THRESHOLD = 49900; // ₹499, in paise
export const FLAT_SHIPPING = 4900; // ₹49, in paise

/** paise -> rupees (number) */
export const toRupees = (paise) => (Number(paise) || 0) / 100;

/** paise -> "₹1,499" / "₹1,499.50" */
export function formatPrice(paise, { currency = CURRENCY } = {}) {
  const value = toRupees(paise);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/** Percentage off, or 0 when there is no real discount. */
export function discountPercent(price, originalPrice) {
  const p = Number(price);
  const o = Number(originalPrice);
  if (!o || !p || o <= p) return 0;
  return Math.round(((o - p) / o) * 100);
}

/**
 * Is this product purchasable right now?
 * physical -> needs stock, digital / service -> always available.
 */
export function isAvailable(product) {
  if (!product) return false;
  if (product.type === "physical") return Number(product.stock_quantity) > 0;
  return true;
}

/**
 * Totals for a list of line items.
 * item: { unit_price, quantity, type? }  (unit_price in paise)
 * Shipping only applies when at least one physical item is present.
 */
export function calculateTotals(items = []) {
  const subtotal = items.reduce(
    (sum, i) => sum + (Number(i.unit_price) || 0) * (Number(i.quantity) || 0),
    0,
  );
  const needsShipping = items.some((i) => i.type === "physical");
  const shipping =
    subtotal === 0 || !needsShipping || subtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : FLAT_SHIPPING;
  const tax = Math.round(subtotal * TAX_RATE);
  return {
    subtotal,
    tax,
    shipping,
    total: subtotal + tax + shipping,
    needsShipping,
    amountToFreeShipping:
      needsShipping && subtotal < FREE_SHIPPING_THRESHOLD
        ? FREE_SHIPPING_THRESHOLD - subtotal
        : 0,
  };
}

import { Lock, Loader2 } from "lucide-react";
import { ProductImage } from "../../Shared/ProductImage";
import { formatPrice } from "@/lib/pricing";
import { sortImages } from "@/lib/product-utils";

/** All amounts are in paise. */
export function OrderSummary({ items = [], totals, loading = false }) {
  return (
    <div className="rounded-3xl border border-border bg-card p-6 shadow-lift lg:sticky lg:top-24">
      <h2 className="font-display text-xl font-bold">Order summary</h2>

      <ul className="mt-5 max-h-72 space-y-3 overflow-y-auto pr-1">
        {items.map((item) => {
          const image = sortImages(item.products?.product_images || [])[0];
          return (
            <li key={item.id} className="flex gap-3 rounded-xl bg-secondary/50 p-3">
              <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                <ProductImage src={image?.image_url} alt={item.product_name} type={item.products?.type} sizes="56px" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{item.product_name}</p>
                {item.variant_label && <p className="truncate text-xs text-muted-foreground">{item.variant_label}</p>}
                <p className="mt-0.5 text-xs text-muted-foreground">Qty {item.quantity} · {formatPrice(item.unit_price)} each</p>
              </div>
              <p className="text-sm font-semibold">{formatPrice(item.unit_price * item.quantity)}</p>
            </li>
          );
        })}
      </ul>

      <dl className="mt-5 space-y-2.5 border-t border-border pt-5 text-sm">
        <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd className="font-medium">{formatPrice(totals.subtotal)}</dd></div>
        <div className="flex justify-between"><dt className="text-muted-foreground">GST (18%)</dt><dd className="font-medium">{formatPrice(totals.tax)}</dd></div>
        {totals.needsShipping && (
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Shipping</dt>
            <dd className="font-medium">{totals.shipping === 0 ? <span className="text-emerald-600">Free</span> : formatPrice(totals.shipping)}</dd>
          </div>
        )}
        {totals.amountToFreeShipping > 0 && (
          <p className="text-xs text-muted-foreground">Add {formatPrice(totals.amountToFreeShipping)} more for free shipping</p>
        )}
        <div className="flex items-baseline justify-between border-t border-border pt-4">
          <dt className="font-semibold">Total</dt>
          <dd className="font-display text-3xl font-bold">{formatPrice(totals.total)}</dd>
        </div>
      </dl>

      <button
        type="submit"
        disabled={loading}
        className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-ink text-base font-semibold text-cream shadow-soft transition hover:bg-brand hover:shadow-glow disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? <><Loader2 className="size-4 animate-spin" /> Placing order…</> : <><Lock className="size-4" /> Place order · {formatPrice(totals.total)}</>}
      </button>
      <p className="mt-3 text-center text-xs text-muted-foreground">Prices are re-checked when your order is placed.</p>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Loader2, Minus, PackageOpen, Plus, ShieldCheck, ShoppingBag, Trash2, Truck } from "lucide-react";
import { useCart } from "@/lib/hooks/useCart";
import { useSession } from "@/lib/hooks/useSession";
import { ProductImage } from "@/components/direction-3-premium/Shared/ProductImage";
import { formatPrice, FREE_SHIPPING_THRESHOLD } from "@/lib/pricing";
import { sortImages } from "@/lib/product-utils";

export default function CartPage() {
  const router = useRouter();
  const { user, loading: sessionLoading } = useSession();
  const { cart, totals, itemCount, loading, error, remove, updateQuantity, clear } = useCart();
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState("");

  async function run(id, fn) {
    setBusyId(id);
    setActionError("");
    try {
      await fn();
    } catch (err) {
      setActionError(err.message || "Something went wrong");
    } finally {
      setBusyId(null);
    }
  }

  if (loading || sessionLoading) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <Loader2 className="size-8 animate-spin text-muted-foreground" aria-label="Loading your cart" />
      </div>
    );
  }

  if (!user) {
    return (
      <Empty
        title="Sign in to see your cart"
        text="Your cart is saved to your account so you can pick up where you left off."
        action={<Link href="/auth/login?redirect=/cart" className="btn-ink">Sign in</Link>}
      />
    );
  }

  if (cart.length === 0) {
    return (
      <Empty
        title="Your cart is empty"
        text="Looks like you haven't added anything yet. Browse the store to find something you'll love."
        action={<Link href="/#collection" className="btn-ink"><ShoppingBag className="size-4" /> Browse the store</Link>}
      />
    );
  }

  const progress = Math.min(100, Math.round((totals.subtotal / FREE_SHIPPING_THRESHOLD) * 100));

  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">Your cart</h1>
          <p className="mt-1 text-muted-foreground">{itemCount} {itemCount === 1 ? "item" : "items"}</p>
        </div>
        <Link href="/#collection" className="group inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" /> Continue shopping
        </Link>
      </div>

      {(error || actionError) && (
        <p role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{actionError || error}</p>
      )}

      <div className="grid gap-8 lg:grid-cols-3">
        <ul className="space-y-4 lg:col-span-2">
          {cart.map((item) => {
            const product = item.products;
            const image = sortImages(product?.product_images || [])[0];
            const busy = busyId === item.id;
            const max = product?.type === "physical" ? Math.max(1, Math.min(product.stock_quantity || 1, 10)) : product?.type === "digital" ? 1 : 5;
            return (
              <li key={item.id} className={`flex gap-4 rounded-2xl border border-border bg-card p-4 shadow-soft transition-opacity sm:gap-5 sm:p-5 ${busy ? "opacity-60" : ""}`}>
                <Link href={`/product/${product?.slug || ""}`} className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-muted sm:size-28">
                  <ProductImage src={image?.image_url} alt={image?.alt_text || item.product_name} type={product?.type} sizes="112px" />
                </Link>

                <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link href={`/product/${product?.slug || ""}`} className="line-clamp-2 font-display text-lg font-semibold leading-snug hover:text-brand">
                        {item.product_name}
                      </Link>
                      {item.variant_label && <p className="mt-0.5 text-sm text-muted-foreground">{item.variant_label}</p>}
                    </div>
                    <p className="shrink-0 font-display text-lg font-bold">{formatPrice(item.unit_price * item.quantity)}</p>
                  </div>

                  <div className="flex items-center justify-between">
                    {max > 1 ? (
                      <div className="inline-flex items-center rounded-full border border-input">
                        <button aria-label="Decrease quantity" disabled={busy || item.quantity <= 1} onClick={() => run(item.id, () => updateQuantity(item.id, item.quantity - 1))} className="grid size-9 place-items-center rounded-full hover:bg-secondary disabled:opacity-40"><Minus className="size-3.5" /></button>
                        <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                        <button aria-label="Increase quantity" disabled={busy || item.quantity >= max} onClick={() => run(item.id, () => updateQuantity(item.id, item.quantity + 1))} className="grid size-9 place-items-center rounded-full hover:bg-secondary disabled:opacity-40"><Plus className="size-3.5" /></button>
                      </div>
                    ) : (
                      <span className="text-sm text-muted-foreground">{formatPrice(item.unit_price)}</span>
                    )}
                    <button onClick={() => run(item.id, () => remove(item.id))} disabled={busy} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition hover:text-red-600">
                      {busy ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />} Remove
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
          <li>
            <button onClick={() => run("all", clear)} className="text-sm text-muted-foreground underline-offset-4 hover:text-red-600 hover:underline">Clear cart</button>
          </li>
        </ul>

        <aside>
          <div className="rounded-3xl border border-border bg-card p-6 shadow-lift lg:sticky lg:top-24">
            <h2 className="font-display text-xl font-bold">Order summary</h2>

            {totals.needsShipping && (
              <div className="mt-4 rounded-xl bg-secondary/70 p-3.5">
                <p className="flex items-center gap-2 text-sm">
                  <Truck className="size-4 text-brand" />
                  {totals.amountToFreeShipping > 0
                    ? <>Add <b>{formatPrice(totals.amountToFreeShipping)}</b> for free shipping</>
                    : <b>You&apos;ve unlocked free shipping</b>}
                </p>
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-border" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full rounded-full bg-brand transition-all duration-500" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}

            <dl className="mt-5 space-y-3 text-sm">
              <Row label="Subtotal" value={formatPrice(totals.subtotal)} />
              <Row label="GST (18%)" value={formatPrice(totals.tax)} />
              {totals.needsShipping && <Row label="Shipping" value={totals.shipping === 0 ? "Free" : formatPrice(totals.shipping)} />}
              <div className="flex items-baseline justify-between border-t border-border pt-4">
                <dt className="text-base font-semibold">Total</dt>
                <dd className="font-display text-3xl font-bold">{formatPrice(totals.total)}</dd>
              </div>
            </dl>

            <button onClick={() => router.push("/checkout")} className="group mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-ink text-base font-semibold text-cream shadow-soft transition hover:bg-brand hover:shadow-glow">
              Checkout <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </button>
            <p className="mt-4 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="size-4 text-emerald-600" /> Secure checkout
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

function Empty({ title, text, action }) {
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <div className="mb-6 grid size-20 place-items-center rounded-3xl bg-accent text-brand"><PackageOpen className="size-9" strokeWidth={1.5} /></div>
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-3 max-w-sm text-muted-foreground">{text}</p>
      <div className="mt-8">{action}</div>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Zap, ShoppingBag, Check, Loader2, Minus, Plus, Clock } from "lucide-react";
import { useCart } from "@/lib/hooks/useCart";
import { useSession } from "@/lib/hooks/useSession";
import { formatPrice, isAvailable } from "@/lib/pricing";
import { SignInDialog } from "../../Shared/SignInDialog";
import { cn } from "@/lib/utils";

export function V2PurchasePanel({ product }) {
  const router = useRouter();
  const { user } = useSession();
  const { add } = useCart();

  const variants = product.product_variants || [];
  const [variantId, setVariantId] = useState(variants[0]?.id ?? null);
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(null); // 'cart' | 'buy'
  const [added, setAdded] = useState(false);
  const [error, setError] = useState("");
  const [askLogin, setAskLogin] = useState(null);

  const variant = variants.find((v) => v.id === variantId) || null;
  const unitPrice = product.price + (variant?.price_modifier || 0);
  const total = unitPrice * quantity;

  const stock = useMemo(() => {
    if (product.type !== "physical") return null;
    const v = variant?.stock_quantity;
    return Number.isFinite(v) && variant ? Math.min(v, product.stock_quantity) : product.stock_quantity;
  }, [product, variant]);
  const available = isAvailable(product) && (stock === null || stock > 0);
  const maxQty = product.type === "physical" ? Math.min(stock || 1, 10) : product.type === "digital" ? 1 : 5;

  async function addToCart(thenCheckout) {
    if (!user) {
      setAskLogin(thenCheckout ? "continue to checkout" : "add items to your cart");
      return;
    }
    setBusy(thenCheckout ? "buy" : "cart");
    setError("");
    try {
      await add(product, quantity, variantId, variant?.label ?? null);
      if (thenCheckout) {
        router.push("/checkout");
        return;
      }
      setAdded(true);
      setTimeout(() => setAdded(false), 2200);
    } catch (err) {
      setError(err.message || "Couldn't add to cart. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-lift lg:sticky lg:top-24">
        <div className="bg-ink px-6 py-5 text-cream">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-cream/60">Your price</p>
          <p className="mt-1 font-display text-4xl font-bold">{formatPrice(total)}</p>
          {variant?.price_modifier ? (
            <p className="mt-0.5 text-xs text-cream/60">
              {formatPrice(product.price)} {variant.price_modifier > 0 ? "+" : "−"} {formatPrice(Math.abs(variant.price_modifier))} ({variant.label})
            </p>
          ) : null}
          {quantity > 1 && <p className="mt-0.5 text-xs text-cream/60">{quantity} × {formatPrice(unitPrice)}</p>}
        </div>

        <div className="space-y-5 p-6">
          {variants.length > 0 && (
            <fieldset className="space-y-2">
              <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Option</legend>
              {variants.map((v) => {
                const selected = v.id === variantId;
                return (
                  <label
                    key={v.id}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3.5 transition",
                      selected ? "border-ink bg-secondary/60 shadow-sm" : "border-border hover:border-ink/40",
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <input type="radio" name="variant" checked={selected} onChange={() => setVariantId(v.id)} className="accent-[hsl(var(--brand))]" />
                      <span className="text-sm font-medium">{v.label}</span>
                    </span>
                    <span className="text-right text-sm">
                      <span className="font-medium">{formatPrice(product.price + (v.price_modifier || 0))}</span>
                      {v.price_modifier ? (
                        <span className="block text-xs text-muted-foreground">
                          {v.price_modifier > 0 ? "+" : "−"}{formatPrice(Math.abs(v.price_modifier))} to base price
                        </span>
                      ) : null}
                    </span>
                  </label>
                );
              })}
            </fieldset>
          )}

          {maxQty > 1 && available && (
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Quantity</span>
              <div className="inline-flex items-center rounded-full border border-input">
                <button aria-label="Decrease quantity" onClick={() => setQuantity((q) => Math.max(1, q - 1))} disabled={quantity <= 1} className="grid size-10 place-items-center rounded-full transition hover:bg-secondary disabled:opacity-40">
                  <Minus className="size-4" />
                </button>
                <span className="w-8 text-center text-sm font-semibold" aria-live="polite">{quantity}</span>
                <button aria-label="Increase quantity" onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))} disabled={quantity >= maxQty} className="grid size-10 place-items-center rounded-full transition hover:bg-secondary disabled:opacity-40">
                  <Plus className="size-4" />
                </button>
              </div>
            </div>
          )}

          {available ? (
            stock !== null && stock <= 5 && (
              <p className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                <Clock className="size-4" /> Only {stock} left in stock
              </p>
            )
          ) : (
            <p className="flex items-center gap-2 rounded-xl bg-stone-100 px-3 py-2.5 text-sm font-medium text-stone-700">
              <Clock className="size-4" /> This item is currently sold out
            </p>
          )}

          {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

          <div className="space-y-2.5">
            <button
              onClick={() => addToCart(false)}
              disabled={!available || busy !== null}
              className={cn(
                "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl text-base font-semibold text-white shadow-soft transition-all disabled:cursor-not-allowed disabled:opacity-50",
                added ? "bg-emerald-600" : "bg-ink hover:bg-brand hover:shadow-glow",
              )}
            >
              {busy === "cart" ? <><Loader2 className="size-4 animate-spin" /> Adding…</> : added ? <><Check className="size-4" /> Added to cart</> : <><ShoppingBag className="size-4" /> Add to cart</>}
            </button>
            <button
              onClick={() => addToCart(true)}
              disabled={!available || busy !== null}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-ink/20 bg-white text-base font-semibold transition hover:border-ink disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy === "buy" ? <Loader2 className="size-4 animate-spin" /> : <Zap className="size-4" />} Buy now
            </button>
          </div>

          <p className="flex items-center justify-center gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
            <ShieldCheck className="size-4 text-emerald-600" /> Secure checkout · Taxes calculated at checkout
          </p>
        </div>
      </div>
      <SignInDialog open={Boolean(askLogin)} onOpenChange={(o) => !o && setAskLogin(null)} action={askLogin || "continue"} />
    </>
  );
}

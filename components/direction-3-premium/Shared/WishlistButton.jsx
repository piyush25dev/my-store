"use client";

import { useState } from "react";
import { Heart, Loader2 } from "lucide-react";
import { useSession } from "@/lib/hooks/useSession";
import { useWishlist } from "@/lib/hooks/useWishlist";
import { SignInDialog } from "./SignInDialog";
import { cn } from "@/lib/utils";

/**
 * Heart button. `variant="icon"` is a round overlay button (cards, galleries);
 * `variant="full"` is a labelled button. Hidden for creators and admins.
 */
export function WishlistButton({ productId, variant = "icon", className }) {
  const { user, isShopper, loading: sessionLoading } = useSession();
  const { toggle, isInWishlist } = useWishlist();
  const [busy, setBusy] = useState(false);
  const [askLogin, setAskLogin] = useState(false);

  if (sessionLoading || !isShopper) return null;

  const saved = isInWishlist(productId);

  async function onClick(e) {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      setAskLogin(true);
      return;
    }
    setBusy(true);
    try {
      await toggle(productId);
    } catch (err) {
      console.error("Wishlist error:", err);
    } finally {
      setBusy(false);
    }
  }

  const Icon = busy ? Loader2 : Heart;
  const label = saved ? "Remove from wishlist" : "Save to wishlist";

  return (
    <>
      {variant === "icon" ? (
        <button
          type="button"
          onClick={onClick}
          disabled={busy}
          aria-label={label}
          aria-pressed={saved}
          className={cn(
            "grid size-10 place-items-center rounded-full shadow-soft backdrop-blur transition-all duration-200 hover:scale-110 disabled:opacity-70",
            saved ? "bg-brand text-white" : "bg-white/90 text-ink hover:bg-white",
            className,
          )}
        >
          <Icon className={cn("size-[18px]", busy && "animate-spin", saved && !busy && "fill-current")} />
        </button>
      ) : (
        <button
          type="button"
          onClick={onClick}
          disabled={busy}
          aria-pressed={saved}
          className={cn(
            "inline-flex h-12 items-center justify-center gap-2 rounded-xl border px-5 text-sm font-semibold transition-all disabled:opacity-70",
            saved
              ? "border-brand/30 bg-accent text-accent-foreground"
              : "border-input bg-white text-ink hover:bg-secondary",
            className,
          )}
        >
          <Icon className={cn("size-4", busy && "animate-spin", saved && !busy && "fill-current text-brand")} />
          {saved ? "Saved" : "Save"}
        </button>
      )}
      <SignInDialog open={askLogin} onOpenChange={setAskLogin} action="save items to your wishlist" />
    </>
  );
}

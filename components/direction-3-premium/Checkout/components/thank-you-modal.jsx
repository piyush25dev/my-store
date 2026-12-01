"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Copy, Check, Home, ListOrdered } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatPrice } from "@/lib/pricing";

export function ThankYouModal({ open, order, itemCount = 0, paymentMethod }) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(order?.order_number || "");
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (err) {
      console.error("Copy failed:", err);
    }
  }

  // The cart is already empty at this point, so leaving the modal must not
  // drop the user back on a redirecting checkout page.
  const go = (href) => router.push(href);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && go("/")}>
      <DialogContent className="w-[95vw] max-w-lg rounded-3xl p-0">
        <div className="space-y-6 p-6 sm:p-8">
          <div className="text-center">
            <span className="mx-auto mb-4 grid size-16 place-items-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="size-9" />
            </span>
            <DialogTitle className="text-2xl font-bold sm:text-3xl">Order placed</DialogTitle>
            <DialogDescription className="mt-2">
              Thank you! Your order is in. You can follow it from your dashboard.
            </DialogDescription>
          </div>

          <dl className="space-y-3 rounded-2xl bg-secondary/60 p-5 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Order number</dt>
              <dd className="flex items-center gap-2 font-mono font-semibold">
                {order?.order_number}
                <button onClick={copy} aria-label="Copy order number" className="grid size-7 place-items-center rounded-md hover:bg-white">
                  {copied ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
                </button>
              </dd>
            </div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Items</dt><dd className="font-medium">{itemCount}</dd></div>
            {paymentMethod && <div className="flex justify-between"><dt className="text-muted-foreground">Payment method</dt><dd className="font-medium capitalize">{paymentMethod}</dd></div>}
            <div className="flex justify-between border-t border-border pt-3"><dt className="font-semibold">Total</dt><dd className="font-display text-xl font-bold">{formatPrice(order?.total_amount)}</dd></div>
          </dl>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              onClick={() => go("/")}
              className="inline-flex min-h-12 h-12 shrink-0 w-full flex-1 items-center justify-center gap-2 rounded-xl border border-input bg-white px-4 text-sm font-semibold transition hover:bg-secondary sm:w-auto"
            >
              <Home className="size-4 shrink-0" />
              <span>Keep shopping</span>
            </button>

            <button
              onClick={() => go("/dashboard/customer/orders")}
              className="inline-flex min-h-12 h-12 shrink-0 w-full flex-1 items-center justify-center gap-2 rounded-xl bg-ink px-4 text-sm font-semibold text-cream transition hover:bg-brand sm:w-auto"
            >
              <ListOrdered className="size-4 shrink-0" />
              <span>View my orders</span>
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

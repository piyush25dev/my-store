"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { BackgroundDecorations } from "./BackgroundDecorations";
import { StoreHeader } from "./StoreHeader";
import { FeaturedProduct } from "./FeaturedProduct";
import { ProductCollection } from "./ProductCollection";
import { FooterCTA, SiteFooter } from "./FooterCTA";
import { normalizeProduct } from "@/lib/product-utils";

function Skeleton() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="skeleton aspect-[4/3] rounded-none" />
          <div className="space-y-3 p-5">
            <div className="skeleton h-4 w-2/3" />
            <div className="skeleton h-3 w-full" />
            <div className="skeleton h-6 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function StorePremium() {
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        setLoading(true);
        setError(null);
        // One request for everything (was two, and featured items vanished from the grid)
        const res = await fetch("/api/products?limit=60", { signal: controller.signal });
        if (!res.ok) throw new Error("We couldn't load the products right now.");
        const data = await res.json();
        setProducts((data.products || []).map(normalizeProduct));
        setTotal(data.pagination?.total ?? data.products?.length ?? 0);
      } catch (err) {
        if (err.name !== "AbortError") setError(err.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [attempt]);

  const featured = useMemo(() => products.find((p) => p.featured) || null, [products]);
  const rest = useMemo(() => products.filter((p) => p.id !== featured?.id), [products, featured]);
  const digitalCount = useMemo(() => products.filter((p) => p.type === "digital").length, [products]);
  const creatorCount = useMemo(() => new Set(products.map((p) => p.creatorName).filter(Boolean)).size, [products]);

  return (
    <main className="relative">
      <BackgroundDecorations />
      <div className="container-page pb-8 pt-6 sm:pt-8">
        <StoreHeader productCount={total} creatorCount={creatorCount} digitalCount={digitalCount} loading={loading} />

        {error ? (
          <div role="alert" className="mb-20 flex flex-col items-center rounded-3xl border border-border bg-white py-16 text-center">
            <span className="mb-4 grid size-14 place-items-center rounded-full bg-red-50 text-red-600">
              <AlertTriangle className="size-6" />
            </span>
            <h2 className="text-xl font-semibold">Something went wrong</h2>
            <p className="mt-1 text-muted-foreground">{error}</p>
            <button onClick={() => setAttempt((n) => n + 1)} className="mt-6 rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-cream">
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="mb-20"><Skeleton /></div>
        ) : products.length === 0 ? (
          <div className="mb-20 rounded-3xl border border-dashed border-border bg-white/60 py-20 text-center">
            <h2 className="text-xl font-semibold">No products yet</h2>
            <p className="mt-1 text-muted-foreground">Check back soon, new creators are joining all the time.</p>
          </div>
        ) : (
          <>
            <FeaturedProduct product={featured} />
            <ProductCollection products={rest} />
          </>
        )}

        <FooterCTA />
        <SiteFooter />
      </div>
    </main>
  );
}

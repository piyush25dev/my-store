"use client";

import { use, useEffect, useState } from "react";
import ProductIndex from "@/components/direction-3-premium/Product/ProductIndex";
import { ProductNotFound } from "@/components/ui/not-found";

function PageSkeleton() {
  return (
    <div className="container-page py-8" aria-busy="true" aria-label="Loading product">
      <div className="skeleton mb-6 h-5 w-32" />
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="skeleton aspect-[4/3] lg:col-span-2" />
        <div className="skeleton h-96" />
      </div>
    </div>
  );
}

export default function ProductPage({ params }) {
  const { slug } = use(params);
  const [state, setState] = useState({ status: "loading", product: null, related: [] });

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const res = await fetch(`/api/products/${encodeURIComponent(slug)}`, { signal: controller.signal });
        if (res.status === 404) return setState({ status: "notfound", product: null, related: [] });
        if (!res.ok) throw new Error("Failed to load product");
        const { product } = await res.json();

        document.title = `${product.name} | Creator Studio`;

        // Related: same type first, then anything else
        let related = [];
        try {
          const relRes = await fetch("/api/products?limit=24", { signal: controller.signal });
          if (relRes.ok) {
            const { products } = await relRes.json();
            const others = products.filter((p) => p.id !== product.id);
            related = [...others.filter((p) => p.type === product.type), ...others.filter((p) => p.type !== product.type)].slice(0, 4);
          }
        } catch (err) {
          if (err.name === "AbortError") return;
        }
        setState({ status: "ready", product, related });
      } catch (err) {
        if (err.name !== "AbortError") setState({ status: "error", product: null, related: [] });
      }
    })();
    return () => {
      controller.abort();
      document.title = "Creator Studio";
    };
  }, [slug]);

  if (state.status === "loading") return <PageSkeleton />;
  if (state.status === "notfound") return <ProductNotFound backUrl="/" />;
  if (state.status === "error") {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="text-2xl font-bold">We couldn&apos;t load this product</h1>
        <p className="mt-2 text-muted-foreground">Please check your connection and try again.</p>
        <button onClick={() => location.reload()} className="mt-6 rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-cream">Reload</button>
      </div>
    );
  }
  return <ProductIndex product={state.product} related={state.related} />;
}

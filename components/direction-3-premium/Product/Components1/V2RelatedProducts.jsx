import { ProductCard } from "../../Store/ProductCard";
import { normalizeProduct } from "@/lib/product-utils";

export function V2RelatedProducts({ products = [] }) {
  if (!products.length) return null;
  return (
    <section aria-labelledby="related-title">
      <p className="eyebrow">Keep browsing</p>
      <h2 id="related-title" className="mb-6 mt-1 text-2xl font-bold sm:text-3xl">You might also like</h2>
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {products.map((p) => (
          <ProductCard key={p.id} product={normalizeProduct(p)} />
        ))}
      </div>
    </section>
  );
}

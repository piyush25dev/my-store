"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Star, Download, Package, Clock, RefreshCw, KeyRound, Truck } from "lucide-react";
import { ProductImage } from "../../Shared/ProductImage";
import { WishlistButton } from "../../Shared/WishlistButton";
import { ShareMenu } from "../../Shared/ShareMenu";
import { Price } from "../../Shared/Price";
import { discountPercent } from "@/lib/pricing";
import { sortImages, typeLabel } from "@/lib/product-utils";

function Facts({ product }) {
  const facts = [];
  if (product.type === "digital") {
    facts.push([Download, "Instant download"]);
    if (product.digital_license_type) facts.push([KeyRound, `${product.digital_license_type} licence`]);
    if (product.lifetime_updates) facts.push([RefreshCw, "Lifetime updates"]);
  } else if (product.type === "physical") {
    if (product.delivery_days) facts.push([Truck, `Ships in ${product.delivery_days} day${product.delivery_days > 1 ? "s" : ""}`]);
    if (product.weight_grams) facts.push([Package, `${product.weight_grams} g`]);
  } else if (product.type === "service") {
    if (product.delivery_days) facts.push([Clock, `Delivered in ${product.delivery_days} day${product.delivery_days > 1 ? "s" : ""}`]);
  }
  if (!facts.length) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {facts.map(([Icon, label]) => (
        <li key={label} className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-medium capitalize text-secondary-foreground">
          <Icon className="size-3.5 text-brand" />
          {label}
        </li>
      ))}
    </ul>
  );
}

export function V2ProductHeader({ product }) {
  const images = sortImages(product.product_images || []);
  const [index, setIndex] = useState(0);
  const current = images[index];
  const discount = discountPercent(product.price, product.original_price);
  const reviewCount = product.product_reviews?.length || 0;
  const rating = product.average_rating || 0;
  const href = `/product/${product.slug}`;

  const step = (d) => setIndex((i) => (i + d + images.length) % images.length);

  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
      <div className="grid gap-0 md:grid-cols-2">
        {/* Gallery */}
        <div className="p-4 sm:p-6">
          <div className="group relative aspect-square overflow-hidden rounded-2xl bg-muted">
            <ProductImage
              key={current?.image_url || "none"}
              src={current?.image_url}
              alt={current?.alt_text || product.name}
              type={product.type}
              priority
              sizes="(max-width: 768px) 100vw, 40vw"
            />
            {discount > 0 && (
              <span className="absolute left-3 top-3 rounded-full bg-brand px-2.5 py-1 text-xs font-bold text-white shadow-glow">
                -{discount}%
              </span>
            )}
            {images.length > 1 && (
              <>
                <button onClick={() => step(-1)} aria-label="Previous image" className="absolute left-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow-soft backdrop-blur transition hover:bg-white md:opacity-0 md:group-hover:opacity-100">
                  <ChevronLeft className="size-4" />
                </button>
                <button onClick={() => step(1)} aria-label="Next image" className="absolute right-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow-soft backdrop-blur transition hover:bg-white md:opacity-0 md:group-hover:opacity-100">
                  <ChevronRight className="size-4" />
                </button>
                <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-ink/70 px-2.5 py-1 text-[11px] font-medium text-cream backdrop-blur">
                  {index + 1} / {images.length}
                </span>
              </>
            )}
          </div>

          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {images.map((img, i) => (
                <button
                  key={img.id || i}
                  onClick={() => setIndex(i)}
                  aria-label={`Show image ${i + 1}`}
                  aria-current={i === index}
                  className={`relative size-16 shrink-0 overflow-hidden rounded-lg border-2 transition sm:size-20 ${
                    i === index ? "border-brand" : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  <ProductImage src={img.image_url} alt={img.alt_text || `${product.name} ${i + 1}`} type={product.type} sizes="80px" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col gap-5 p-6 sm:p-8 md:pl-2">
          <div className="flex items-start justify-between gap-3">
            <span className="rounded-full border border-brand/20 bg-accent px-3 py-1 text-xs font-semibold uppercase tracking-wider text-accent-foreground">
              {typeLabel(product.type)}
            </span>
            <div className="flex items-center gap-2">
              <WishlistButton productId={product.id} className="border border-input" />
              <ShareMenu name={product.name} tagline={product.short_description} href={href} />
            </div>
          </div>

          <div>
            <h1 className="text-3xl font-bold leading-tight sm:text-4xl">{product.name}</h1>
            {product.business_name && (
              <p className="mt-2 text-sm text-muted-foreground">by <span className="font-medium text-foreground">{product.business_name}</span></p>
            )}
          </div>

          {reviewCount > 0 && (
            <div className="flex items-center gap-2 text-sm">
              <div className="flex gap-0.5" aria-hidden>
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star key={i} className={`size-4 ${i < Math.round(rating) ? "fill-amber-400 text-amber-400" : "fill-stone-200 text-stone-200"}`} />
                ))}
              </div>
              <span className="font-semibold">{rating}</span>
              <span className="text-muted-foreground">({reviewCount} review{reviewCount === 1 ? "" : "s"})</span>
            </div>
          )}

          {product.short_description && <p className="text-base leading-relaxed text-muted-foreground">{product.short_description}</p>}

          <Price price={product.price} originalPrice={product.original_price} size="xl" showSavings className="border-t border-border pt-5" />

          <Facts product={product} />
        </div>
      </div>
    </div>
  );
}

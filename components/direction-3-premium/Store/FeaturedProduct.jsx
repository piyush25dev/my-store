
"use client";

import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

import { ProductImage } from "../Shared/ProductImage";
import { WishlistButton } from "../Shared/WishlistButton";
import { Price } from "../Shared/Price";
import { productHref } from "@/lib/product-utils";

export function FeaturedProduct({ product }) {
  if (!product) return null;

  const href = productHref(product);

  return (
    <section
      id="featured"
      aria-labelledby="featured-title"
      className="mb-14 scroll-mt-24 sm:mb-16 lg:mb-20"
    >
      {/* Section heading */}
      <div className="mb-5 flex items-center gap-3 sm:mb-6">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-brand sm:size-10">
          <Sparkles className="size-4 sm:size-[18px]" />
        </span>

        <div className="min-w-0">
          <p className="eyebrow">Featured</p>
          <h2
            id="featured-title"
            className="text-xl font-bold sm:text-2xl lg:text-3xl"
          >
            Editor&apos;s pick
          </h2>
        </div>
      </div>

      {/* Featured product card */}
      <div className="grid min-w-0 overflow-hidden rounded-2xl border border-border bg-card shadow-lift sm:rounded-3xl md:grid-cols-2">

        {/* Product image */}
        <div className="relative aspect-[4/3] min-w-0 overflow-hidden sm:aspect-[5/4] md:aspect-auto md:min-h-[380px] lg:min-h-[440px]">
          <ProductImage
            src={product.image}
            alt={product.imageAlt}
            type={product.type}
            priority
            sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 50vw"
          />

          {/* Discount badge */}
          {product.discount > 0 && (
            <span className="absolute left-3 top-3 rounded-full bg-brand px-3 py-1 text-xs font-bold text-white shadow-glow sm:left-4 sm:top-4 sm:text-sm">
              Save {product.discount}%
            </span>
          )}
        </div>

        {/* Product details */}
        <div className="flex min-w-0 flex-col justify-center gap-4 p-5 sm:gap-5 sm:p-7 md:p-8 lg:gap-6 lg:p-10 xl:p-14">

          {/* Product labels */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="max-w-full rounded-full border border-brand/20 bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
              {product.typeLabel}
            </span>

            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${product.inStock
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-stone-100 text-stone-600"
                }`}
            >
              {product.inStock ? "Available now" : "Sold out"}
            </span>
          </div>

          {/* Product information */}
          <div className="min-w-0">
            {product.creatorName && (
              <p className="mb-2 text-xs text-muted-foreground sm:text-sm">
                by {product.creatorName}
              </p>
            )}

            <h3 className="break-words text-2xl font-bold leading-tight sm:text-3xl lg:text-4xl">
              {product.name}
            </h3>

            {product.tagline && (
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:mt-4 sm:text-base lg:text-lg">
                {product.tagline}
              </p>
            )}
          </div>

          {/* Price */}
          <div className="min-w-0">
            <Price
              price={product.price}
              originalPrice={product.originalPrice}
              size="xl"
              showSavings
            />
          </div>

          {/* Actions */}

          
<div className="flex flex-row flex-wrap items-center gap-2 sm:gap-3">
  <Link
    href={href}
    className="group inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-cream shadow-soft transition hover:bg-brand sm:h-12 sm:gap-2 sm:px-7 sm:text-base"
  >
    View details
    <ArrowRight className="size-3.5 shrink-0 transition-transform group-hover:translate-x-1 sm:size-4" />
  </Link>

  <WishlistButton
    productId={product.id}
    variant="full"
    className="h-10 rounded-full px-3 text-xs sm:h-12 sm:px-5 sm:text-sm"
  />
</div>


        </div>
      </div>
    </section>
  );
}

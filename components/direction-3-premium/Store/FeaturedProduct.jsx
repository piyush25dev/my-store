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
  const soldOut = !product.inStock;

  return (
    <section
      id="featured"
      aria-labelledby="featured-title"
      className="mb-14 scroll-mt-24 sm:mb-16 lg:mb-20"
    >
      {/* Section heading */}
      <div className="mb-5 flex items-center gap-3 sm:mb-7">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand text-white shadow-glow sm:size-11">
          <Sparkles className="size-4 sm:size-5" />
        </span>

        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground sm:text-sm">
            Hand-picked this week
          </p>
          <h2
            id="featured-title"
            className="text-xl font-bold tracking-tight sm:text-2xl lg:text-3xl"
          >
            Editor&apos;s pick
          </h2>
        </div>
      </div>

      {/* Card with a soft brand glow behind it */}
      <div className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-3 -z-10 rounded-[2.25rem] bg-gradient-to-br from-brand/20 via-transparent to-accent blur-2xl"
        />

        <div className="group grid min-w-0 overflow-hidden rounded-3xl border border-border bg-card p-2 shadow-lift sm:p-3 md:grid-cols-2 md:gap-3">
          {/* Image */}
          <div className="relative aspect-[4/3] min-w-0 overflow-hidden rounded-[1.25rem] bg-muted sm:aspect-[5/4] sm:rounded-[1.5rem] md:aspect-auto md:min-h-[380px] lg:min-h-[440px]">
            <div
              className={`absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${
                soldOut ? "grayscale" : ""
              }`}
            >
              <ProductImage
                src={product.image}
                alt={product.imageAlt}
                type={product.type}
                priority
                sizes="(max-width: 767px) 100vw, 50vw"
              />
            </div>

            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-ink/55 to-transparent" />

            <span className="absolute left-3 top-3 rounded-full border border-white/25 bg-ink/50 px-3 py-1 text-xs font-medium text-cream backdrop-blur-md sm:left-4 sm:top-4">
              {product.typeLabel}
            </span>

            {product.discount > 0 && (
              <span className="absolute bottom-3 left-3 rounded-full bg-brand px-3.5 py-1.5 text-xs font-bold text-white shadow-glow sm:bottom-4 sm:left-4 sm:text-sm">
                Save {product.discount}%
              </span>
            )}

            {soldOut && (
              <div className="absolute inset-0 grid place-items-center bg-ink/45 backdrop-blur-[2px]">
                <span className="rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-ink shadow-lift">
                  Sold out
                </span>
              </div>
            )}
          </div>

          {/* Details */}
          <div className="flex min-w-0 flex-col justify-center gap-5 p-4 sm:p-6 lg:gap-6 lg:p-10 xl:p-12">
            {/* Availability + creator */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  soldOut
                    ? "bg-stone-100 text-stone-600"
                    : "bg-emerald-50 text-emerald-700"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full ${
                    soldOut ? "bg-stone-400" : "bg-emerald-500"
                  }`}
                />
                {soldOut ? "Sold out" : "Available now"}
              </span>

              {product.creatorName && (
                <span className="text-xs text-muted-foreground sm:text-sm">
                  by{" "}
                  <span className="font-medium text-foreground">
                    {product.creatorName}
                  </span>
                </span>
              )}
            </div>

            {/* Title + tagline */}
            <div className="min-w-0">
              <h3 className="break-words text-2xl font-bold leading-[1.1] tracking-tight sm:text-3xl lg:text-4xl xl:text-5xl">
                {product.name}
              </h3>

              {product.tagline && (
                <p className="mt-3 max-w-prose text-sm leading-relaxed text-muted-foreground sm:mt-4 sm:text-base lg:text-lg">
                  {product.tagline}
                </p>
              )}
            </div>

            {/* Price panel */}
            <div className="min-w-0 rounded-2xl border border-dashed border-border bg-secondary/60 px-4 py-3 sm:px-5 sm:py-4">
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
                className="group/cta inline-flex h-11 items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-cream shadow-soft transition hover:bg-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 sm:h-12 sm:px-8 sm:text-base"
              >
                View details
                <ArrowRight className="size-4 shrink-0 transition-transform group-hover/cta:translate-x-1 motion-reduce:transition-none" />
              </Link>

              <WishlistButton
                productId={product.id}
                variant="full"
                className="h-11 rounded-full px-4 text-sm sm:h-12 sm:px-6"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
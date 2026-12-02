"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ProductImage } from "../Shared/ProductImage";
import { WishlistButton } from "../Shared/WishlistButton";
import { ShareMenu } from "../Shared/ShareMenu";
import { Price } from "../Shared/Price";
import { productHref } from "@/lib/product-utils";

export function ProductCard({ product }) {
  const href = productHref(product);
  const soldOut = !product.inStock;
  const initial = product.creatorName?.trim().charAt(0).toUpperCase();

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card p-2 shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:border-brand/40 hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      {/* Media */}
      <div className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem] bg-muted">
        <Link href={href} aria-label={product.name} className="absolute inset-0 z-0">
          <ProductImage
            src={product.image}
            alt={product.imageAlt}
            type={product.type}
            className={`transition-transform duration-700 ease-out group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${
              soldOut ? "grayscale" : ""
            }`}
          />
        </Link>

        {/* Soft bottom fade so badges stay readable on any image */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink/60 via-ink/15 to-transparent" />

        {/* Top row: type chip + wishlist */}
        <div className="absolute inset-x-3 top-3 z-10 flex items-start justify-between gap-2">
          <span className="pointer-events-none rounded-full border border-white/20 bg-ink/50 px-3 py-1 text-xs font-medium text-cream backdrop-blur-md">
            {product.typeLabel}
          </span>
          <WishlistButton productId={product.id} />
        </div>

        {/* Bottom row: discount */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-end justify-between">
          {product.discount > 0 ? (
            <span className="rounded-full bg-brand px-3 py-1 text-xs font-bold text-white shadow-glow">
              Save {product.discount}%
            </span>
          ) : (
            <span />
          )}
        </div>

        {soldOut && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center bg-ink/50 backdrop-blur-[2px]">
            <span className="rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-ink shadow-lift">
              Sold out
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col px-3 pb-3 pt-4">
        {product.creatorName && (
          <div className="mb-2 flex items-center gap-2">
            <span
              aria-hidden="true"
              className="grid size-5 place-items-center rounded-full bg-brand/15 text-[10px] font-bold text-brand"
            >
              {initial}
            </span>
            <p className="truncate text-xs font-medium text-muted-foreground">{product.creatorName}</p>
          </div>
        )}

        <h3 className="line-clamp-1 text-lg font-semibold leading-snug tracking-tight transition-colors group-hover:text-brand">
          <Link href={href} className="after:absolute after:inset-0 after:z-[1] after:content-['']" tabIndex={-1}>
            {product.name}
          </Link>
        </h3>

        <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm leading-relaxed text-muted-foreground">
          {product.tagline}
        </p>

        {/* Footer */}
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-dashed border-border pt-4">
          <Price price={product.price} originalPrice={product.originalPrice} />
          <span className="relative z-[2] flex items-center gap-2">
            <ShareMenu
              name={product.name}
              tagline={product.tagline}
              href={href}
              triggerClassName="size-9 border-transparent bg-secondary"
            />
            <Link
              href={href}
              aria-label={`View ${product.name}`}
              className="group/cta flex h-9 items-center gap-1 rounded-full bg-ink px-2.5 text-sm font-medium text-cream transition-all duration-300 group-hover:bg-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
            >
              <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-300 group-hover:max-w-[3rem] group-hover:pl-1.5 group-hover:opacity-100">
                View
              </span>
              <ArrowUpRight className="size-4 transition-transform duration-300 group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5" />
            </Link>
          </span>
        </div>
      </div>
    </article>
  );
}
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

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <Link href={href} aria-label={product.name} className="absolute inset-0 z-0">
          <ProductImage
            src={product.image}
            alt={product.imageAlt}
            type={product.type}
            className="transition-transform duration-700 group-hover:scale-105"
          />
        </Link>

        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between">
          <span className="rounded-full bg-ink/70 px-3 py-1 text-xs font-medium text-cream backdrop-blur">
            {product.typeLabel}
          </span>
          {product.discount > 0 && (
            <span className="rounded-full bg-brand px-2.5 py-1 text-xs font-bold text-white shadow-glow">
              -{product.discount}%
            </span>
          )}
        </div>

        {!product.inStock && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center bg-ink/55 backdrop-blur-[2px]">
            <span className="rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-ink">Sold out</span>
          </div>
        )}

        <div className="absolute bottom-3 right-3 z-10 opacity-100 transition sm:translate-y-1 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:focus-within:translate-y-0 sm:focus-within:opacity-100">
          <WishlistButton productId={product.id} />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        {product.creatorName && (
          <p className="mb-1 truncate text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {product.creatorName}
          </p>
        )}
        <h3 className="line-clamp-1 text-lg font-semibold leading-snug">
          <Link href={href} className="after:absolute after:inset-0 after:z-[1] after:content-['']" tabIndex={-1}>
            {product.name}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm text-muted-foreground">{product.tagline}</p>

        <div className="mt-4 flex items-end justify-between gap-3">
          <Price price={product.price} originalPrice={product.originalPrice} />
          <span className="relative z-[2] flex items-center gap-1.5">
            <ShareMenu name={product.name} tagline={product.tagline} href={href} triggerClassName="size-9 border-transparent bg-secondary" />
            <Link
              href={href}
              className="grid size-9 place-items-center rounded-full bg-ink text-cream transition group-hover:bg-brand"
              aria-label={`View ${product.name}`}
            >
              <ArrowUpRight className="size-4" />
            </Link>
          </span>
        </div>
      </div>
    </article>
  );
}

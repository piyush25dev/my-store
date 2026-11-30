"use client";

import { useMemo, useRef, useState } from "react";
import { Search, SearchX } from "lucide-react";
import { ProductCard } from "./ProductCard";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { cn } from "@/lib/utils";

const PER_PAGE = 9;
const FILTERS = [
  { value: "all", label: "All" },
  { value: "digital", label: "Digital" },
  { value: "physical", label: "Physical" },
  { value: "service", label: "Services" },
];
const SORTS = {
  newest: { label: "Newest", fn: (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0) },
  low: { label: "Price: low to high", fn: (a, b) => a.price - b.price },
  high: { label: "Price: high to low", fn: (a, b) => b.price - a.price },
};

export function ProductCollection({ products }) {
  const [type, setType] = useState("all");
  const [sort, setSort] = useState("newest");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const ref = useRef(null);

  const counts = useMemo(() => {
    const c = { all: products.length };
    for (const p of products) c[p.type] = (c[p.type] || 0) + 1;
    return c;
  }, [products]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .filter((p) => type === "all" || p.type === type)
      .filter((p) => !q || `${p.name} ${p.tagline} ${p.creatorName || ""}`.toLowerCase().includes(q))
      .sort(SORTS[sort].fn);
  }, [products, type, query, sort]);

  const totalPages = Math.max(1, Math.ceil(visible.length / PER_PAGE));
  const current = Math.min(page, totalPages);
  const start = (current - 1) * PER_PAGE;
  const pageItems = visible.slice(start, start + PER_PAGE);

  const goTo = (n) => {
    setPage(Math.max(1, Math.min(n, totalPages)));
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const change = (setter) => (v) => {
    setter(v);
    setPage(1);
  };

  return (
    <section id="collection" ref={ref} aria-labelledby="collection-title" className="mb-20 scroll-mt-24">
      <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="eyebrow">The collection</p>
          <h2 id="collection-title" className="mt-1 text-3xl font-bold sm:text-4xl">Browse everything</h2>
          <p className="mt-2 text-muted-foreground">Hand-picked tools, templates and goods from independent creators.</p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="relative block">
            <span className="sr-only">Search products</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => change(setQuery)(e.target.value)}
              placeholder="Search products…"
              className="h-11 w-full rounded-full border border-input bg-white pl-10 pr-4 text-sm shadow-sm outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/20 sm:w-64"
            />
          </label>
          <label>
            <span className="sr-only">Sort by</span>
            <select
              value={sort}
              onChange={(e) => change(setSort)(e.target.value)}
              className="h-11 w-full rounded-full border border-input bg-white px-4 text-sm shadow-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20 sm:w-auto"
            >
              {Object.entries(SORTS).map(([k, s]) => (
                <option key={k} value={k}>{s.label}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div role="tablist" aria-label="Product type" className="-mx-1 mb-8 flex gap-2 overflow-x-auto px-1 pb-1">
        {FILTERS.filter((f) => f.value === "all" || counts[f.value]).map((f) => (
          <button
            key={f.value}
            role="tab"
            aria-selected={type === f.value}
            onClick={() => change(setType)(f.value)}
            className={cn(
              "shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition",
              type === f.value
                ? "border-ink bg-ink text-cream shadow-soft"
                : "border-border bg-white text-foreground hover:border-ink/40",
            )}
          >
            {f.label}
            <span className={cn("ml-2 text-xs", type === f.value ? "text-cream/70" : "text-muted-foreground")}>
              {counts[f.value] || 0}
            </span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center rounded-3xl border border-dashed border-border bg-white/60 py-20 text-center">
          <SearchX className="mb-4 size-10 text-muted-foreground" strokeWidth={1.5} />
          <p className="text-lg font-semibold">Nothing matches that</p>
          <p className="mt-1 text-sm text-muted-foreground">Try a different search or filter.</p>
          <button
            onClick={() => { setQuery(""); setType("all"); setPage(1); }}
            className="mt-5 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-cream"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {pageItems.map((product, i) => (
              <div key={product.id} className="animate-fade-in-up" style={{ animationDelay: `${i * 45}ms` }}>
                <ProductCard product={product} />
              </div>
            ))}
          </div>

          {totalPages > 1 && (


            <div className="mt-8 sm:mt-12 w-full">
              <Pagination>
                <PaginationContent>
                  {/* Previous */}
                  <PaginationItem>
                    <PaginationPrevious
                      href="#collection"
                      onClick={(e) => {
                        e.preventDefault()
                        goTo(current - 1)
                      }}
                      className={
                        current === 1
                          ? "pointer-events-none opacity-40"
                          : ""
                      }
                    />
                  </PaginationItem>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => {
                    if (
                      n === 1 ||
                      n === totalPages ||
                      Math.abs(n - current) <= 1
                    ) {
                      return (
                        <PaginationItem key={n}>
                          <PaginationLink
                            href="#collection"
                            isActive={n === current}
                            onClick={(e) => {
                              e.preventDefault()
                              goTo(n)
                            }}
                          >
                            {n}
                          </PaginationLink>
                        </PaginationItem>
                      )
                    }

                    if (
                      (n === 2 && current > 3) ||
                      (n === totalPages - 1 && current < totalPages - 2)
                    ) {
                      return (
                        <PaginationItem key={n}>
                          <PaginationEllipsis />
                        </PaginationItem>
                      )
                    }

                    return null
                  })}

                  {/* Next */}
                  <PaginationItem>
                    <PaginationNext
                      href="#collection"
                      onClick={(e) => {
                        e.preventDefault()
                        goTo(current + 1)
                      }}
                      className={
                        current === totalPages
                          ? "pointer-events-none opacity-40"
                          : ""
                      }
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>

              <p className="mt-4 text-center text-xs sm:text-sm text-muted-foreground">
                Showing {start + 1}–{Math.min(start + PER_PAGE, visible.length)} of {visible.length}
              </p>
            </div>


          )}
        </>
      )}
    </section>
  );
}

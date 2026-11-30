"use client";

import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useSession } from "@/lib/hooks/useSession";

// three.js needs the browser, so the canvas is not server rendered
const StoreHeaderScene = dynamic(() => import("./store-header-scene"), { ssr: false });

export function StoreHeader({ productCount = 0, creatorCount = 0, digitalCount = 0, loading = false }) {
  // Which stat is hovered or focused. The scene reads it every frame,
  // so setting it never re-renders React.
  const { user, role } = useSession();
  const focus = useRef(null);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const set = (key) => {
    clearTimeout(timer.current);
    focus.current = key;
  };
  const handlers = (key) => ({
    onPointerEnter: (e) => e.pointerType === "mouse" && set(key),
    onPointerLeave: (e) => e.pointerType === "mouse" && set(null),
    onFocus: () => set(key),
    onBlur: () => set(null),
    onPointerDown: (e) => {
      if (e.pointerType === "mouse") return;
      set(key);
      timer.current = setTimeout(() => (focus.current = null), 2500);
    },
  });

  const show = (n) => (loading ? "–" : n.toLocaleString("en-IN"));
  const stats = [
    { key: "products", value: show(productCount), label: "Products", dot: "#ef8aa3" },
    { key: "creators", value: show(creatorCount), label: "Creators", dot: "#f6efe6" },
    { key: "digital", value: show(digitalCount), label: "Instant downloads", dot: "#f4b95a" },
  ];

  return (
    <section
      aria-labelledby="store-title"
      className="relative isolate mb-16 overflow-hidden rounded-3xl bg-ink text-cream ring-1 ring-white/10 sm:mb-20"
    >
      <div className="absolute inset-x-0 top-0 h-[46%] lg:inset-0 lg:h-auto" aria-hidden>
        <StoreHeaderScene focus={focus} />
      </div>

      {/* keeps the text readable over the scene */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-ink via-ink/70 to-transparent lg:bg-gradient-to-r lg:from-ink lg:via-ink/60 lg:to-transparent lg:[mask-image:linear-gradient(to_right,black_45%,transparent_75%)]"
      />

      <div className="relative z-10 flex min-h-[700px] flex-col justify-end gap-8 p-6 sm:p-10 sm:min-h-[620px] lg:min-h-[580px] lg:justify-center lg:p-16">
        <div className="flex max-w-xl flex-col items-start gap-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-sm text-cream/80 backdrop-blur">
            <span aria-hidden className="size-1.5 rounded-full bg-gold" />
            Independent creators, one studio
          </span>

          <h1 id="store-title" className="text-5xl font-bold leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl">
            Creator
            <br />
            <span className="bg-gradient-to-r from-[#ef8aa3] to-gold bg-clip-text text-transparent">Studio</span>
          </h1>

          <p className="max-w-md text-base text-cream/75 sm:text-lg">
            Tools, templates and goods thoughtfully made by independent creators, ready when you are.
          </p>

          <div className="flex flex-wrap gap-3">
            <Link
              href="#collection"
              className="group inline-flex h-12 items-center gap-2 rounded-full bg-cream px-7 text-base font-semibold text-ink transition hover:bg-white"
            >
              Explore collection
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
            {(!user || role === "creator") && (
              <Link
                href={user ? "/dashboard/creator/overview" : "/auth/signup"}
                className="inline-flex h-12 items-center rounded-full border border-white/25 px-7 text-base font-medium text-cream transition hover:bg-white/10"
              >
                {user ? "Creator dashboard" : "Sell your work"}
              </Link>
            )}
          </div>

          <div role="group" aria-label="Store highlights" className="-ml-3 mt-1 flex flex-wrap gap-x-2 gap-y-1">
            {stats.map((s) => (
              <button
                key={s.key}
                type="button"
                {...handlers(s.key)}
                className="rounded-xl px-3 py-2 text-left transition-colors hover:bg-white/10 focus-visible:bg-white/10"
              >
                <span className="flex items-center gap-2 font-display text-2xl font-semibold">
                  <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: s.dot }} />
                  {s.value}
                </span>
                <span className="text-sm text-cream/60">{s.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

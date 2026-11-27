"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Bricolage_Grotesque } from "next/font/google";
import { ArrowRight } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

// three.js needs the browser, so the canvas is not server rendered
const StoreHeaderScene = dynamic(() => import("./store-header-scene"), {
  ssr: false,
  loading: () => null,
});
const display = Bricolage_Grotesque({ subsets: ["latin"] });

// The dot colour matches what lights up in the 3D scene
const STATS = [
  { key: "products", value: "Curated", label: "Product selection", dot: "#ef8aa3" },
  { key: "creators", value: "Original", label: "Independent creators", dot: "#f6efe6" },
  { key: "rating", value: "Thoughtful", label: "Made with purpose", dot: "#f4b95a" },
];

export function StoreHeader() {
  // Which stat is hovered or focused. The scene reads it every frame,
  // so setting it never re-renders React.
  const focus = useRef(null);
  const [enableScene, setEnableScene] = useState(false);

  // The 3D scene is decorative. Keep it out of the critical rendering path,
  // and skip it on small/touch devices where it costs more than it adds.
  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const smallScreen = window.matchMedia("(max-width: 767px), (pointer: coarse)").matches;
    if (reduceMotion || smallScreen) return;

    let idleId;
    let timerId;
    const start = () => setEnableScene(true);

    if ("requestIdleCallback" in window) {
      idleId = window.requestIdleCallback(start, { timeout: 2500 });
    } else {
      timerId = window.setTimeout(start, 1200);
    }

    return () => {
      if (idleId && "cancelIdleCallback" in window) window.cancelIdleCallback(idleId);
      if (timerId) window.clearTimeout(timerId);
    };
  }, []);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const set = (key) => {
    clearTimeout(timer.current);
    focus.current = key;
  };
  const statHandlers = (key) => ({
    onPointerEnter: (e) => e.pointerType === "mouse" && set(key),
    onPointerLeave: (e) => e.pointerType === "mouse" && set(null),
    onFocus: () => set(key),
    onBlur: () => set(null),
    // touch: highlight for a moment after a tap
    onPointerDown: (e) => {
      if (e.pointerType === "mouse") return;
      set(key);
      timer.current = setTimeout(() => (focus.current = null), 2500);
    },
  });

  return (
    <section
      aria-labelledby="store-title"
      className="relative isolate mb-20 overflow-hidden rounded-3xl bg-[#1a1220] text-[#f6efe6] ring-1 ring-white/10"
    >
      {/* 3D scene */}
      <div className="absolute inset-0" aria-hidden>
        {enableScene ? <StoreHeaderScene focus={focus} /> : null}
      </div>

      {/* keeps the text readable over the scene */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-[#1a1220] via-[#1a1220]/60 to-transparent lg:bg-gradient-to-r lg:from-[#1a1220] lg:via-[#1a1220]/60 lg:to-transparent lg:[mask-image:linear-gradient(to_right,black_45%,transparent_75%)]"
      />

      <div className="relative z-10 flex min-h-[640px] flex-col justify-end gap-8 p-6 sm:p-10 lg:min-h-[700px] lg:justify-center lg:p-16">
        <div className="flex max-w-xl flex-col items-start gap-6">
          <div className="flex items-center gap-3">
            <Avatar className="size-10 border border-white/25">
              <AvatarFallback className="bg-[#f4b95a] font-semibold text-[#1a1220]">CS</AvatarFallback>
            </Avatar>
            <span className="text-sm text-[#f6efe6]/75">Featured collection</span>
          </div>

          <h1
            id="store-title"
            className={`${display.className} text-5xl font-bold leading-[0.95] tracking-tight sm:text-6xl lg:text-8xl`}
          >
            Creator
            <br />
            Studio
          </h1>

          <p className="max-w-md text-base text-[#f6efe6]/75 sm:text-lg">
            A premium collection of thoughtfully crafted tools and products for modern creators.
          </p>

          <div className="flex flex-wrap gap-3">
            <a
              href="#product-collection"
              className="group inline-flex h-12 items-center rounded-full bg-[#f6efe6] px-7 text-base font-semibold text-[#1a1220] transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f4b95a]"
            >
              Explore collection
              <ArrowRight className="ml-2 size-4 transition-transform group-hover:translate-x-1" />
            </a>
            <a
              href="#store-footer"
              className="inline-flex h-12 items-center rounded-full border border-white/25 bg-transparent px-7 text-base font-semibold text-[#f6efe6] transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f4b95a]"
            >
              Learn more
            </a>
          </div>

          <div role="group" aria-label="Studio highlights" className="-ml-3 mt-2 flex flex-wrap gap-x-2 gap-y-1">
            {STATS.map((s) => (
              <button
                key={s.key}
                type="button"
                {...statHandlers(s.key)}
                className="rounded-xl px-3 py-2 text-left transition-colors hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4b95a]"
              >
                <span className={`${display.className} flex items-center gap-2 text-2xl font-semibold`}>
                  <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: s.dot }} />
                  {s.value}
                </span>
                <span className="text-sm text-[#f6efe6]/60">{s.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
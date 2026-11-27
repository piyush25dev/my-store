"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

// three.js needs the browser, so skip server rendering for the canvas
const ProductScene = dynamic(() => import("./product-scene"), { ssr: false });

// ---- Edit your content here -------------------------------------------------
const PRODUCT = {
  name: "Strata Runner",
  price: "$128",
  modelUrl: "/model/shoe.glb",
  tintMaterial: "body", // material name that the colour swatches recolour
};

const COLORS = [
  { name: "Clay", value: "#b4572f" },
  { name: "Ink", value: "#24324a" },
  { name: "Moss", value: "#55663d" },
  { name: "Bone", value: "#e4dfd3" },
];

// align: which side the text sits on (the shoe moves to the opposite side)
const CHAPTERS = [
  {
    id: "intro",
    align: "left",
    title: PRODUCT.name,
    text: "A lightweight everyday sneaker with a knit upper and a cushioned sole.",
    cta: true,
  },
  {
    id: "upper",
    align: "right",
    title: "Knit upper",
    text: "One-piece knit that breathes and moves with your foot, with no seams to rub.",
  },
  {
    id: "sole",
    align: "left",
    title: "Cushioned sole",
    text: "Dual-density foam for soft landings, with a rubber outsole that grips wet pavement.",
  },
  {
    id: "buy",
    align: "center",
    title: "Ready when you are",
    text: "Free returns for 30 days. Ships in 2 business days.",
    cta: true,
  },
];
// -----------------------------------------------------------------------------

const ALIGN = {
  left: "items-start text-left lg:justify-center lg:px-16",
  right: "items-end text-right lg:justify-center lg:px-16",
  center: "items-center text-center lg:justify-end lg:pb-20",
};

export default function HeroSection() {
  const sectionRef = useRef(null);
  const progress = useRef(0);
  const [chapter, setChapter] = useState(0);
  const [color, setColor] = useState(COLORS[0]);
  const [reduceMotion, setReduceMotion] = useState(false);

  // Scroll progress goes into a ref so the 3D scene reads it every frame
  // without re-rendering React. Only the chapter index lives in state.
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = sectionRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / total));
      progress.current = p;
      setChapter(Math.round(p * (CHAPTERS.length - 1)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduceMotion(mq.matches);
    const onChange = (e) => setReduceMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const goTo = useCallback(
    (i) => {
      const el = sectionRef.current;
      if (!el) return;
      const total = el.offsetHeight - window.innerHeight;
      const top = el.offsetTop + (i / (CHAPTERS.length - 1)) * total;
      window.scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
    },
    [reduceMotion]
  );

  const Swatches = (
    <div role="radiogroup" aria-label="Choose a colour" className="flex items-center gap-3">
      {COLORS.map((c) => (
        <button
          key={c.name}
          type="button"
          role="radio"
          aria-checked={color.name === c.name}
          aria-label={c.name}
          onClick={() => setColor(c)}
          style={{ backgroundColor: c.value }}
          className={`size-9 rounded-full border border-black/10 outline-offset-4 transition focus-visible:outline-2 focus-visible:outline-ring ${
            color.name === c.name
              ? "ring-2 ring-foreground ring-offset-2 ring-offset-background"
              : "hover:scale-105"
          }`}
        />
      ))}
      <span className="ml-1 text-sm text-muted-foreground">{color.name}</span>
    </div>
  );

  return (
    // Tall wrapper = scroll distance. The sticky child stays on screen while it plays.
    <section ref={sectionRef} className="relative h-[500vh]" aria-label={PRODUCT.name}>
      <div className="sticky top-0 h-svh w-full overflow-hidden">
        {/* soft colour glow that follows the selected colour */}
        <div
          aria-hidden
          className="absolute left-1/2 top-1/2 size-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25 blur-3xl transition-colors duration-700"
          style={{ backgroundColor: color.value }}
        />

        {/* 3D canvas */}
        <div className="absolute inset-0">
          <ProductScene
            progress={progress}
            color={color.value}
            modelUrl={PRODUCT.modelUrl}
            tintMaterial={PRODUCT.tintMaterial}
            reduceMotion={reduceMotion}
          />
        </div>

        {/* legibility gradient behind the text on small screens */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-background to-transparent lg:hidden" />

        {/* Chapter text */}
        {CHAPTERS.map((c, i) => {
          const active = chapter === i;
          return (
            <div
              key={c.id}
              aria-hidden={!active}
              className={`pointer-events-none absolute inset-0 flex flex-col justify-end gap-4 p-6 pb-16 transition duration-500 motion-reduce:transition-none ${
                ALIGN[c.align]
              } ${active ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`}
            >
              <div
                className={`flex max-w-md flex-col gap-4 ${
                  c.align === "right" ? "items-end" : c.align === "center" ? "items-center" : "items-start"
                } ${active ? "pointer-events-auto" : ""}`}
              >
                {i === 0 && <Badge variant="secondary">New in {color.name}</Badge>}
                <h2
                  className={`text-balance font-semibold tracking-tight ${
                    i === 0 ? "text-4xl sm:text-5xl lg:text-6xl" : "text-3xl sm:text-4xl lg:text-5xl"
                  }`}
                >
                  {c.title}
                </h2>
                <p className="text-lg text-muted-foreground">{c.text}</p>
                {c.cta && (
                  <>
                    {Swatches}
                    <div className="flex flex-wrap gap-3 pt-1">
                      <Button size="lg" tabIndex={active ? 0 : -1}>
                        Add to cart · {PRODUCT.price}
                      </Button>
                      {i === 0 && (
                        <Button size="lg" variant="outline" tabIndex={active ? 0 : -1} onClick={() => goTo(1)}>
                          Explore the details
                        </Button>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })}

        {/* Chapter navigation: the pill is the current chapter */}
        <nav
          aria-label="Product chapters"
          className="absolute right-3 top-1/2 flex -translate-y-1/2 flex-col gap-3 lg:right-6"
        >
          {CHAPTERS.map((c, i) => (
            <button
              key={c.id}
              type="button"
              aria-label={c.title}
              aria-current={chapter === i}
              onClick={() => goTo(i)}
              className={`w-2 rounded-full bg-foreground transition-all duration-300 outline-offset-4 focus-visible:outline-2 focus-visible:outline-ring ${
                chapter === i ? "h-7 opacity-90" : "h-2 opacity-25 hover:opacity-50"
              }`}
            />
          ))}
        </nav>

        {/* Scroll hint, only on the first chapter */}
        <div
          aria-hidden
          className={`pointer-events-none absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2 text-sm text-muted-foreground transition-opacity duration-300 ${
            chapter === 0 ? "opacity-100" : "opacity-0"
          }`}
        >
          <ArrowDown className="size-4 motion-safe:animate-bounce" />
          Scroll to turn the shoe
        </div>
      </div>
    </section>
  );
}
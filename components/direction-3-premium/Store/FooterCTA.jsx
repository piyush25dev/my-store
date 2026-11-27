import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

export function FooterCTA() {
  return (
    <section
      id="store-footer"
      className="relative isolate overflow-hidden rounded-2xl bg-[#1a1220] px-6 py-10 text-center text-[#f6efe6] shadow-[0_24px_70px_-35px_rgba(26,18,32,0.7)] sm:rounded-3xl sm:px-10 sm:py-14 lg:px-16"
    >
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-28 -z-10 size-72 rounded-full bg-[#f4b95a]/15 blur-3xl" />
      <div className="mx-auto flex max-w-2xl flex-col items-center">
        <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium tracking-wide text-[#f4d7a0]">
          <Sparkles className="size-3.5" /> MADE FOR THE CREATIVE MIND
        </span>
        <h2 className="mb-3 text-2xl font-semibold tracking-tight sm:text-3xl lg:text-4xl">
          Find your next favourite thing.
        </h2>
        <p className="mb-7 max-w-lg text-sm leading-6 text-[#f6efe6]/65 sm:text-base">
          Discover thoughtful products from independent creators and make something great happen.
        </p>
        <Link
          href="/auth/signup"
          className="group inline-flex h-12 items-center justify-center rounded-full bg-[#f6efe6] px-7 text-sm font-semibold text-[#1a1220] transition hover:-translate-y-0.5 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f4b95a]"
        >
          Join Creator Studio
          <ArrowRight className="ml-2 size-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </section>
  );
}

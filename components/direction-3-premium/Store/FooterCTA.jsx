"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useSession } from "@/lib/hooks/useSession";

export function FooterCTA() {
  const { user, role, loading } = useSession();
  // Signed-in customers/admins have no "start selling" action; hide the block.
  if (loading || (user && role !== "creator")) return null;
  return (
    <section className="relative overflow-hidden rounded-3xl bg-ink px-6 py-14 text-center text-cream sm:px-12 sm:py-20">
      <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 size-72 rounded-full bg-brand/30 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-24 -right-24 size-72 rounded-full bg-gold/20 blur-3xl" />
      <div className="relative mx-auto max-w-2xl">
        <p className="eyebrow !text-gold">For creators</p>
        <h2 className="mt-3 text-3xl font-bold sm:text-5xl">{user ? "Keep your storefront growing" : "Have something worth selling?"}</h2>
        <p className="mt-4 text-base text-cream/70 sm:text-lg">
          Open your storefront in minutes. Sell digital products, physical goods or your time.
        </p>
        <Link
          href={user ? "/dashboard/creator/overview" : "/auth/signup"}
          className="group mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-cream px-8 text-base font-semibold text-ink transition hover:bg-white"
        >
          {user ? "Open your dashboard" : "Start selling"}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </section>
  );
}

export function SiteFooter() {
  const { user } = useSession();
  return (
    <footer className="mt-16 border-t border-border py-8">
      <div className="flex flex-col items-center justify-between gap-4 text-sm text-muted-foreground sm:flex-row">
        <p>© {new Date().getFullYear()} Creator Studio. All rights reserved.</p>
        <nav aria-label="Footer" className="flex gap-6">
          <Link href="/#collection" className="hover:text-foreground">Browse</Link>
          {!user && <Link href="/auth/signup" className="hover:text-foreground">Sell</Link>}
          {!user && <Link href="/auth/login" className="hover:text-foreground">Sign in</Link>}
        </nav>
      </div>
    </footer>
  );
}

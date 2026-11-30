import Link from "next/link";
import { Home } from "lucide-react";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="relative grid min-h-[calc(100vh-4rem)] place-items-center overflow-hidden bg-ink px-4 text-cream">
      <div aria-hidden className="absolute -left-24 -top-24 size-96 rounded-full bg-brand/30 blur-3xl" />
      <div aria-hidden className="absolute -bottom-24 -right-24 size-96 rounded-full bg-gold/20 blur-3xl" />
      <div className="relative max-w-md text-center">
        <p className="font-display text-[8rem] font-bold leading-none tracking-tight sm:text-[10rem]">
          <span className="bg-gradient-to-r from-[#ef8aa3] to-gold bg-clip-text text-transparent">404</span>
        </p>
        <h1 className="mt-2 text-2xl font-bold sm:text-3xl">This page wandered off</h1>
        <p className="mt-3 text-cream/70">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
        <Link href="/" className="group mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-cream px-7 font-semibold text-ink transition hover:bg-white">
          <Home className="size-4" /> Back to the store
        </Link>
      </div>
    </div>
  );
}

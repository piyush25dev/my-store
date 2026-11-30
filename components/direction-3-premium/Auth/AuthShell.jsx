import Link from "next/link";
import { Sparkles, Download, Store, ShieldCheck } from "lucide-react";

const POINTS = [
  [Download, "Instant downloads", "Digital products land in your account right after checkout."],
  [Store, "Independent creators", "Every product is made and sold by the person behind it."],
  [ShieldCheck, "Secure checkout", "Prices are verified on the server every time you order."],
];

export function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-cream lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden className="absolute -left-20 -top-20 size-96 rounded-full bg-brand/30 blur-3xl" />
        <div aria-hidden className="absolute -bottom-24 -right-16 size-96 rounded-full bg-gold/20 blur-3xl" />
        <Link href="/" className="relative inline-flex items-center gap-2 font-display text-lg font-bold">
          <Sparkles className="size-5 text-gold" /> Creator Studio
        </Link>
        <div className="relative max-w-md">
          <h2 className="text-4xl font-bold leading-tight xl:text-5xl">Made by creators, for people who care.</h2>
          <ul className="mt-10 space-y-6">
            {POINTS.map(([Icon, t, d]) => (
              <li key={t} className="flex gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10"><Icon className="size-5 text-gold" /></span>
                <div><p className="font-semibold">{t}</p><p className="text-sm text-cream/65">{d}</p></div>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-cream/50">© {new Date().getFullYear()} Creator Studio</p>
      </aside>

      <main className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md animate-fade-in-up">
          <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
          {subtitle && <p className="mt-2 text-muted-foreground">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <p className="mt-8 text-center text-sm text-muted-foreground">{footer}</p>}
        </div>
      </main>
    </div>
  );
}

export function Field({ label, id, error, hint, children }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p role="alert" className="text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}

/** Only allow same-site relative redirects (prevents open redirects). */
export function safeRedirect(value) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
  return value;
}

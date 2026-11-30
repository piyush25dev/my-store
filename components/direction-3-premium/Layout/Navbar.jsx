
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LogOut,
  LayoutDashboard,
  ChevronDown,
  ShoppingBag,
} from "lucide-react";

import { supabase } from "@/lib/supabase";
import { useSession } from "@/lib/hooks/useSession";
import { useCart } from "@/lib/hooks/useCart";

function Avatar({ profile, initials, size = 32 }) {
  if (profile?.avatar_url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={profile.avatar_url}
        alt="Profile"
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <span
      className="grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-rose-400 to-pink-600 text-xs font-semibold text-white"
      style={{ width: size, height: size }}
    >
      {initials}
    </span>
  );
}

const navigationLinks = [
  ["Shop", "/#collection"],
  ["Featured", "/#featured"],
];

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();

  const { user, profile, role, loading, isShopper } = useSession();
  const { itemCount } = useCart();

  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  // Close dropdown on outside click and Escape
  useEffect(() => {
    const onDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };

    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  // Close dropdown after route changes
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    setOpen(false);

    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Logout failed:", error.message);
      return;
    }

    router.push("/");
  };

  const name = profile?.display_name || "";

  const initials = name
    ? name
        .split(" ")
        .map((n) => n[0] || "")
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : user?.email?.[0]?.toUpperCase() ?? "?";

  const dashboardUrl = `/dashboard/${role || "customer"}/overview`;
  const inDashboard = pathname?.startsWith("/dashboard");

  const NavLinks = ({ mobile = false }) => (
    <nav
      aria-label={mobile ? "Mobile navigation" : "Primary navigation"}
      className={
        mobile
          ? "flex items-center justify-center gap-3"
          : "hidden items-center gap-1 md:flex"
      }
    >
      {navigationLinks.map(([label, href]) => (
        <Link
          key={label}
          href={href}
          className="hidden rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground md:block"
        >
          {label}
        </Link>
      ))}
    </nav>
  );

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/70 bg-background/90 shadow-sm backdrop-blur-xl">

      {/* Main navbar */}
      <div className="container-page flex h-16 items-center justify-between gap-2 sm:gap-4">

        {/* Logo */}
        <Link
          href="/"
          className="group flex min-w-0 shrink items-center gap-2 sm:gap-2.5"
          aria-label="Creator Studio home"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 shadow-glow transition-transform group-hover:scale-105 group-hover:-rotate-3 sm:size-9">
            <span className="font-display text-base font-bold text-white">
              C
            </span>
          </span>

          <span className="truncate font-display text-base font-bold tracking-tight sm:text-lg">
            Creator<span className="text-brand">Studio</span>
          </span>
        </Link>

        {/* Desktop navigation */}
        <NavLinks />

        {/* Right side actions */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">

          {loading ? (
            <div
              className="skeleton size-9 rounded-full"
              aria-hidden="true"
            />
          ) : user ? (
            <>
              {/* Cart */}
              {isShopper && (
                <Link
                  href="/cart"
                  aria-label={`Cart${itemCount ? `, ${itemCount} items` : ""}`}
                  className="relative grid size-9 place-items-center rounded-full text-foreground transition hover:bg-secondary sm:size-10"
                >
                  <ShoppingBag className="size-[19px] sm:size-5" />

                  {itemCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 grid min-w-[18px] place-items-center rounded-full bg-brand px-1 text-[10px] font-bold leading-[18px] text-white shadow-glow">
                      {itemCount > 9 ? "9+" : itemCount}
                    </span>
                  )}
                </Link>
              )}

              {/* Profile dropdown */}
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setOpen((o) => !o)}
                  aria-label="Open account menu"
                  aria-haspopup="menu"
                  aria-expanded={open}
                  className="flex items-center gap-1 rounded-full py-1 pl-0.5 pr-1.5 transition hover:bg-secondary sm:gap-1.5 sm:pr-2"
                >
                  <Avatar profile={profile} initials={initials} />

                  <ChevronDown
                    className={`size-3.5 text-muted-foreground transition-transform ${
                      open ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {open && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full z-[60] mt-2 w-[min(16rem,calc(100vw-1.5rem))] animate-in fade-in slide-in-from-top-2 overflow-hidden rounded-2xl border border-border bg-popover shadow-lift duration-150"
                  >
                    {/* Profile information */}
                    <div className="flex items-center gap-3 border-b border-border px-4 py-3.5">
                      <Avatar
                        profile={profile}
                        initials={initials}
                        size={38}
                      />

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          {name || "Your account"}
                        </p>

                        <p className="truncate text-xs text-muted-foreground">
                          {user.email}
                        </p>

                        {role && (
                          <span className="mt-1 inline-block rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold capitalize text-accent-foreground">
                            {role}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Menu actions */}
                    <div className="space-y-0.5 p-1.5">
                      {!inDashboard && (
                        <Link
                          href={dashboardUrl}
                          role="menuitem"
                          onClick={() => setOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition hover:bg-secondary"
                        >
                          <LayoutDashboard className="size-4 text-muted-foreground" />
                          Dashboard
                        </Link>
                      )}

                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm text-red-600 transition hover:bg-red-50"
                      >
                        <LogOut className="size-4" />
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Login */}
              <Link
                href="/auth/login"
                className="rounded-full px-2.5 py-2 text-xs font-medium transition hover:bg-secondary sm:px-4 sm:text-sm"
              >
                Log in
              </Link>

              {/* Signup */}
              <Link
                href="/auth/signup"
                className="whitespace-nowrap rounded-full bg-ink px-3 py-2 text-xs font-semibold text-cream shadow-soft transition hover:bg-brand hover:shadow-glow sm:px-5 sm:py-2.5 sm:text-sm"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Mobile navigation */}
      <div className="border-t border-border/50 px-3 py-1.5 md:hidden">
        <NavLinks mobile />
      </div>
    </header>
  );
}

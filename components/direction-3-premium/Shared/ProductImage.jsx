"use client";

import Image from "next/image";
import { useState } from "react";
import { Download, Package, Wrench, ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

// Hosts configured in next.config.mjs. Anything else (e.g. a creator-supplied
// image URL) would make next/image throw and crash the whole page, so those
// are rendered with a plain <img> instead.
const OPTIMIZABLE_HOSTS = new Set(["images.unsplash.com", "plus.unsplash.com", "cdn.example.com"]);
try {
  const supa = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname;
  OPTIMIZABLE_HOSTS.add(supa);
} catch {
  /* env not set */
}

function canOptimize(src) {
  if (!src) return false;
  if (src.startsWith("/")) return true; // local file in /public
  try {
    return OPTIMIZABLE_HOSTS.has(new URL(src).hostname);
  } catch {
    return false;
  }
}

const PLACEHOLDER_ICON = { digital: Download, physical: Package, service: Wrench };
const PLACEHOLDER_TONE = {
  digital: "from-rose-100 via-orange-50 to-amber-100",
  physical: "from-amber-100 via-orange-50 to-rose-100",
  service: "from-violet-100 via-fuchsia-50 to-rose-100",
};

/**
 * Safe product image with a graceful placeholder when there is no image
 * or it fails to load. Parent must be `relative` with a defined size.
 */
export function ProductImage({
  src,
  alt,
  type,
  sizes = "(max-width: 768px) 100vw, 33vw",
  priority = false,
  className,
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const Icon = PLACEHOLDER_ICON[type] || ImageOff;
    return (
      <div
        role="img"
        aria-label={alt || "No image available"}
        className={cn(
          "absolute inset-0 flex items-center justify-center bg-gradient-to-br",
          PLACEHOLDER_TONE[type] || "from-stone-100 to-stone-200",
          className,
        )}
      >
        <Icon className="size-10 text-rose-300/80" strokeWidth={1.5} />
      </div>
    );
  }

  if (!canOptimize(src)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt || ""}
        loading={priority ? "eager" : "lazy"}
        onError={() => setFailed(true)}
        className={cn("absolute inset-0 h-full w-full object-cover", className)}
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt || ""}
      fill
      sizes={sizes}
      priority={priority}
      onError={() => setFailed(true)}
      className={cn("object-cover", className)}
    />
  );
}

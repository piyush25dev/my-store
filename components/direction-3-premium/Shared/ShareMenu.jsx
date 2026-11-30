"use client";

import { useState } from "react";
import { Share2, Copy, Check, Mail, Linkedin, Twitter } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

/** Share menu. `href` is the product path; the full URL is built on click. */
export function ShareMenu({ name, tagline, href, className, triggerClassName }) {
  const [copied, setCopied] = useState(false);

  const url = () => `${window.location.origin}${href}`;
  const text = [name, tagline].filter(Boolean).join(" — ");

  async function copy() {
    try {
      await navigator.clipboard.writeText(url());
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (err) {
      console.error("Copy failed:", err);
    }
  }

  async function nativeShare() {
    try {
      await navigator.share({ title: name, text, url: url() });
    } catch (err) {
      if (err.name !== "AbortError") console.error("Share failed:", err);
    }
  }

  const open = (link) => window.open(link, "_blank", "noopener,noreferrer,width=600,height=480");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Share ${name}`}
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "grid size-10 place-items-center rounded-full border border-input bg-white text-ink transition hover:bg-secondary",
            triggerClassName,
          )}
        >
          <Share2 className="size-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={cn("w-52", className)}>
        <DropdownMenuLabel className="text-xs text-muted-foreground">Share</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {typeof navigator !== "undefined" && navigator.share && (
          <DropdownMenuItem onClick={nativeShare}>
            <Share2 className="mr-2 size-4" /> Share…
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={(e) => { e.preventDefault(); copy(); }}>
          {copied ? <Check className="mr-2 size-4 text-emerald-600" /> : <Copy className="mr-2 size-4" />}
          {copied ? "Link copied" : "Copy link"}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() =>
            open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url())}`)
          }
        >
          <Twitter className="mr-2 size-4" /> Twitter / X
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() =>
            open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url())}`)
          }
        >
          <Linkedin className="mr-2 size-4" /> LinkedIn
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => {
            window.location.href = `mailto:?subject=${encodeURIComponent(name)}&body=${encodeURIComponent(`${text}\n\n${url()}`)}`;
          }}
        >
          <Mail className="mr-2 size-4" /> Email
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

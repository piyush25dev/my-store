import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge class names; later Tailwind classes correctly override earlier ones. */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export { discountPercent as getDiscount } from "@/lib/pricing";

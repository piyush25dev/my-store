import { formatPrice, discountPercent } from "@/lib/pricing";
import { cn } from "@/lib/utils";

/** Price with optional strike-through original and savings. Amounts in paise. */
export function Price({ price, originalPrice, size = "md", showSavings = false, className }) {
  const pct = discountPercent(price, originalPrice);
  const sizes = {
    sm: ["text-base", "text-xs"],
    md: ["text-xl", "text-sm"],
    lg: ["text-3xl", "text-base"],
    xl: ["text-4xl sm:text-5xl", "text-lg"],
  }[size];

  return (
    <div className={cn("flex flex-wrap items-baseline gap-x-2.5 gap-y-1", className)}>
      <span className={cn("font-display font-bold tracking-tight text-foreground", sizes[0])}>
        {formatPrice(price)}
      </span>
      {pct > 0 && (
        <>
          <span className={cn("text-muted-foreground line-through", sizes[1])}>
            {formatPrice(originalPrice)}
          </span>
          {showSavings && (
            <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
              Save {formatPrice(originalPrice - price)} ({pct}%)
            </span>
          )}
        </>
      )}
    </div>
  );
}

import { BadgeCheck } from "lucide-react";

export function V2SellerCard({ product }) {
  const creator = product?.creator;
  const name = creator?.business_name || creator?.display_name;
  if (!name) return null;

  return (
    <div className="flex items-center gap-4 rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
      {creator.avatar_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={creator.avatar_url} alt="" className="size-14 shrink-0 rounded-full object-cover ring-2 ring-rose-100" />
      ) : (
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-gradient-to-br from-rose-400 to-pink-600 font-display text-xl font-bold text-white">
          {name.charAt(0).toUpperCase()}
        </span>
      )}
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Created by</p>
        <p className="mt-0.5 flex items-center gap-1.5 truncate font-display text-lg font-semibold">
          {name}
          <BadgeCheck className="size-4 shrink-0 text-brand" aria-label="Creator on Creator Studio" />
        </p>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useSession } from "@/lib/hooks/useSession";
import { V2ProductHeader } from "./Components1/V2ProductHeader";
import { V2PurchasePanel } from "./Components1/V2PurchasePanel";
import { V2SellerCard } from "./Components1/V2SellerCard";
import { V2ProductTabs } from "./Components1/V2ProductTabs";
import { V2RelatedProducts } from "./Components1/V2RelatedProducts";

export default function ProductIndex({ product, related }) {
  const { isShopper, loading } = useSession();
  // Creators and admins can look at products but not buy them
  const showPurchase = !loading && isShopper;

  return (
    <div className="container-page py-6 sm:py-8">
      <Link href="/" className="group mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground">
        <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
        Back to store
      </Link>

      <div className={`grid gap-8 ${showPurchase ? "lg:grid-cols-3" : ""}`}>
        <div className={`min-w-0 space-y-8 ${showPurchase ? "lg:col-span-2" : ""}`}>
          <V2ProductHeader product={product} />
          <V2SellerCard product={product} />
          <V2ProductTabs product={product} />
        </div>
        {showPurchase && (
          <aside className="min-w-0">
            <V2PurchasePanel product={product} />
          </aside>
        )}
      </div>

      <div className="mt-16">
        <V2RelatedProducts products={related} />
      </div>
    </div>
  );
}

import Link from "next/link";
import { PackageSearch, ArrowLeft } from "lucide-react";

export function ProductNotFound({ backUrl = "/" }) {
  return (
    <div className="container-page flex min-h-[60vh] items-center justify-center py-16">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
          <PackageSearch className="size-8" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Product not found</h1>
        <p className="mt-3 text-muted-foreground">
          It may have been removed, renamed, or isn&apos;t published yet.
        </p>
        <Link
          href={backUrl}
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-soft transition hover:bg-primary/90"
        >
          <ArrowLeft className="size-4" />
          Back to the store
        </Link>
      </div>
    </div>
  );
}

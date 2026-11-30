"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useSession } from "@/lib/hooks/useSession";

// /dashboard has no content of its own: send people to their role's overview.
export default function DashboardIndex() {
  const router = useRouter();
  const { user, role, loading } = useSession();

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/auth/login?redirect=/dashboard");
    else if (role) router.replace(`/dashboard/${role}/overview`);
  }, [loading, user, role, router]);

  return (
    <div className="grid min-h-[60vh] place-items-center">
      <Loader2 className="size-8 animate-spin text-muted-foreground" aria-label="Loading your dashboard" />
    </div>
  );
}

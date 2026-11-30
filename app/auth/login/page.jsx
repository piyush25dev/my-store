import { Suspense } from "react";
import LoginPage from "@/components/direction-3-premium/Auth/LoginPage";

export const metadata = { title: "Sign in" };

export default function Page() {
  // useSearchParams() needs a Suspense boundary
  return (
    <Suspense fallback={null}>
      <LoginPage />
    </Suspense>
  );
}

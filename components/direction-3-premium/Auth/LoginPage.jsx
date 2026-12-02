"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/hooks/useAuth";
import { supabase } from "@/lib/supabase";
import { Input } from "@/components/ui/input";
import { AuthShell, Field, safeRedirect } from "./AuthShell";

// Where to send a signed-in user. Never invents a role: unknown means customer.
async function destinationFor(user, redirect) {
  const { data } = await supabase.from("profiles").select("user_role").eq("id", user.id).maybeSingle();
  const role = ["customer", "creator", "admin"].includes(data?.user_role) ? data.user_role : "customer";
  const target = safeRedirect(redirect);
  // don't send someone into another role's dashboard
  if (target && !(target.startsWith("/dashboard/") && !target.startsWith(`/dashboard/${role}`))) return target;
  return `/dashboard/${role}/overview`;
}

export default function LoginPage() {
  const router = useRouter();
  const params = useSearchParams();
  const redirect = params.get("redirect");
  const { signIn, user, loading } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Already signed in? Skip the form.
  useEffect(() => {
    if (loading || !user || submitting) return;
    destinationFor(user, redirect).then((to) => router.replace(to));
  }, [user, loading, submitting, redirect, router]);

  const onChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setError("");
  };

  async function onSubmit(e) {
    e.preventDefault();
    const email = form.email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Please enter a valid email address.");
    if (!form.password) return setError("Please enter your password.");

    setSubmitting(true);
    const { error: authError, user: signedIn } = await signIn(email, form.password);
    if (authError || !signedIn) {
      setError(authError || "We couldn't sign you in.");
      setSubmitting(false);
      return;
    }
    router.replace(await destinationFor(signedIn, redirect));
  }

  if (loading || (user && !submitting)) {
    return <div className="grid min-h-[60vh] place-items-center"><Loader2 className="size-8 animate-spin text-muted-foreground" aria-label="Loading" /></div>;
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to your account to continue."
      footer={<>New here? <Link href="/auth/signup" className="font-semibold text-brand hover:underline">Create an account</Link></>}
    >
      {params.get("verified") === "true" && (
        <p role="status" className="mb-6 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> Account created. Confirm your email if asked, then sign in.
        </p>
      )}
      {params.get("suspended") === "1" && !error && (
        <p role="alert" className="mb-6 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 size-4 shrink-0" /> This account has been suspended. Please contact support.
        </p>
      )}
      {error && (
        <p role="alert" className="mb-6 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 size-4 shrink-0" /> {error}
        </p>
      )}

      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <Field label="Email" id="email">
          <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={onChange} disabled={submitting} />
        </Field>
        <Field label="Password" id="password">
          <div className="relative">
            <Input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" placeholder="••••••••" value={form.password} onChange={onChange} disabled={submitting} className="pr-11" />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </Field>
        <button type="submit" disabled={submitting} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-ink text-base font-semibold text-cream shadow-soft transition hover:bg-brand hover:shadow-glow disabled:opacity-60">
          {submitting ? <><Loader2 className="size-4 animate-spin" /> Signing in…</> : "Sign in"}
        </button>
      </form>
    </AuthShell>
  );
}

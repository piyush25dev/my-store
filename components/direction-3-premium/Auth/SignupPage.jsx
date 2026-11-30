"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, ShoppingBag, Palette } from "lucide-react";
import { useAuth } from "@/lib/hooks/useAuth";
import { useSession } from "@/lib/hooks/useSession";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { AuthShell, Field } from "./AuthShell";

const ROLES = [
  { id: "customer", icon: ShoppingBag, title: "I want to buy", text: "Discover and buy from creators." },
  { id: "creator", icon: Palette, title: "I want to sell", text: "Open a storefront for your work." },
];

function strength(pw) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^a-zA-Z0-9]/.test(pw)) s++;
  return s;
}
const LABELS = ["Too weak", "Weak", "Okay", "Good", "Strong"];
const BARS = ["bg-red-500", "bg-red-500", "bg-amber-500", "bg-emerald-500", "bg-emerald-600"];

export default function SignupPage() {
  const router = useRouter();
  const { signUp } = useAuth();
  const { user, role: sessionRole, loading: sessionLoading } = useSession();
  const [role, setRole] = useState("customer");
  const [form, setForm] = useState({ fullName: "", email: "", password: "", confirm: "" });
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  // Already signed in? There is nothing to sign up for.
  useEffect(() => {
    if (sessionLoading || !user || submitting || done) return;
    router.replace(`/dashboard/${sessionRole || "customer"}/overview`);
  }, [sessionLoading, user, sessionRole, submitting, done, router]);

  const score = strength(form.password);
  const onChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: undefined }));
    setFormError("");
  };

  function validate() {
    const er = {};
    if (form.fullName.trim().length < 2) er.fullName = "Please enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) er.email = "Please enter a valid email.";
    if (form.password.length < 8) er.password = "Use at least 8 characters.";
    else if (score < 2) er.password = "Mix upper and lower case letters and numbers.";
    if (form.confirm !== form.password) er.confirm = "Passwords don't match.";
    setErrors(er);
    return Object.keys(er).length === 0;
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    const { error } = await signUp(form.email.trim(), form.password, form.fullName.trim(), role);
    setSubmitting(false);
    if (error) return setFormError(error);
    setDone(true);
  }

  if (sessionLoading || (user && !done && !submitting)) {
    return <div className="grid min-h-[60vh] place-items-center"><Loader2 className="size-8 animate-spin text-muted-foreground" aria-label="Loading" /></div>;
  }

  if (done) {
    return (
      <AuthShell title="You're in 🎉" subtitle="Your account has been created.">
        <p className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          If email confirmation is on, check your inbox for a link first. Then you can sign in.
        </p>
        <Link href="/auth/login?verified=true" className="btn-ink mt-6 w-full">Continue to sign in</Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="It takes less than a minute."
      footer={<>Already have an account? <Link href="/auth/login" className="font-semibold text-brand hover:underline">Sign in</Link></>}
    >
      {formError && (
        <p role="alert" className="mb-6 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 size-4 shrink-0" /> {formError}
        </p>
      )}

      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">I&apos;m joining as</legend>
          <div className="grid grid-cols-2 gap-3">
            {ROLES.map(({ id, icon: Icon, title, text }) => (
              <label key={id} className={cn("cursor-pointer rounded-xl border p-4 transition", role === id ? "border-ink bg-secondary/60 shadow-sm" : "border-border hover:border-ink/40")}>
                <input type="radio" name="role" value={id} checked={role === id} onChange={() => setRole(id)} className="sr-only" />
                <Icon className={cn("mb-2 size-5", role === id ? "text-brand" : "text-muted-foreground")} />
                <span className="block text-sm font-semibold">{title}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{text}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <Field label="Full name" id="fullName" error={errors.fullName}>
          <Input id="fullName" name="fullName" autoComplete="name" value={form.fullName} onChange={onChange} disabled={submitting} />
        </Field>
        <Field label="Email" id="email" error={errors.email}>
          <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={onChange} disabled={submitting} />
        </Field>
        <Field label="Password" id="password" error={errors.password}>
          <div className="relative">
            <Input id="password" name="password" type={show ? "text" : "password"} autoComplete="new-password" value={form.password} onChange={onChange} disabled={submitting} className="pr-11" />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {form.password && (
            <div className="pt-1" aria-live="polite">
              <div className="flex gap-1">{[1, 2, 3, 4].map((i) => <span key={i} className={cn("h-1 flex-1 rounded-full bg-border transition-colors", i <= score && BARS[score])} />)}</div>
              <p className="mt-1 text-xs text-muted-foreground">{LABELS[score]}</p>
            </div>
          )}
        </Field>
        <Field label="Confirm password" id="confirm" error={errors.confirm}>
          <Input id="confirm" name="confirm" type={show ? "text" : "password"} autoComplete="new-password" value={form.confirm} onChange={onChange} disabled={submitting} />
        </Field>

        <button type="submit" disabled={submitting} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-ink text-base font-semibold text-cream shadow-soft transition hover:bg-brand hover:shadow-glow disabled:opacity-60">
          {submitting ? <><Loader2 className="size-4 animate-spin" /> Creating account…</> : "Create account"}
        </button>
      </form>
    </AuthShell>
  );
}

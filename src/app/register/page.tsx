"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/primitives";

function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    ageConfirmed: false,
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ref = params.get("ref") ?? "";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, referralCode: ref || undefined }),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error ?? "Registration failed");
      }
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card mt-8 w-full max-w-sm p-6">
      <h1 className="text-lg font-black text-white">Create your account</h1>
      <p className="mt-1 text-xs text-muted">Free forever. Upgrade anytime.</p>
      {ref && (
        <p className="mt-2 rounded-lg bg-accent-soft px-3 py-1.5 text-[11px] font-semibold text-accent">
          Referral code applied: {ref}
        </p>
      )}

      <label className="label-xs mt-4 block">Full name</label>
      <Input
        value={form.fullName}
        onChange={(e) => setForm({ ...form, fullName: e.target.value })}
        placeholder="Edwin Kariuki"
        autoComplete="name"
      />

      <label className="label-xs mt-3 block">Email</label>
      <Input
        type="email"
        required
        value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })}
        placeholder="you@example.com"
        autoComplete="email"
      />

      <label className="label-xs mt-3 block">Password (min 8 chars)</label>
      <Input
        type="password"
        required
        minLength={8}
        value={form.password}
        onChange={(e) => setForm({ ...form, password: e.target.value })}
        placeholder="••••••••"
        autoComplete="new-password"
      />

      <label className="mt-4 flex cursor-pointer items-start gap-2 rounded-xl border border-line bg-ink-800 p-3">
        <input
          type="checkbox"
          required
          checked={form.ageConfirmed}
          onChange={(e) => setForm({ ...form, ageConfirmed: e.target.checked })}
          className="mt-0.5 h-4 w-4 accent-[#00E676]"
        />
        <span className="text-xs leading-snug text-slate-300">
          I confirm that I am <strong>18 years or older</strong>, and I
          understand BetIQ provides analysis only — no prediction is
          guaranteed.
        </span>
      </label>

      {error && (
        <p className="mt-3 rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {error}
        </p>
      )}

      <Button type="submit" disabled={busy} className="mt-5 w-full">
        {busy ? "Creating…" : "CREATE FREE ACCOUNT"}
      </Button>

      <p className="mt-4 text-center text-xs text-muted">
        Already registered?{" "}
        <Link href="/login" className="font-semibold text-accent hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}

export default function RegisterPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-ink-850 px-4 py-10">
      <Link href="/"><Logo size={40} /></Link>
      <Suspense fallback={<div className="card mt-8 h-96 w-full max-w-sm animate-pulse" />}>
        <RegisterForm />
      </Suspense>
    </div>
  );
}

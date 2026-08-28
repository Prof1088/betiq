"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/primitives";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error ?? "Login failed");
      }
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-ink-850 px-4">
      <Link href="/"><Logo size={40} /></Link>
      <form onSubmit={submit} className="card mt-8 w-full max-w-sm p-6">
        <h1 className="text-lg font-black text-white">Welcome back</h1>
        <p className="mt-1 text-xs text-muted">
          Don&apos;t Guess. Analyze.
        </p>

        <label className="label-xs mt-5 block">Email</label>
        <Input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
        />

        <label className="label-xs mt-3 block">Password</label>
        <Input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          autoComplete="current-password"
        />

        {error && (
          <p className="mt-3 rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </p>
        )}

        <Button type="submit" disabled={busy} className="mt-5 w-full">
          {busy ? "Signing in…" : "SIGN IN"}
        </Button>

        <p className="mt-4 text-center text-xs text-muted">
          No account?{" "}
          <Link href="/register" className="font-semibold text-accent hover:underline">
            Create one free
          </Link>
        </p>
      </form>
    </div>
  );
}

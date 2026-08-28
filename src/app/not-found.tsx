import Link from "next/link";
import { Logo } from "@/components/layout/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-ink-850 px-4 text-center">
      <Logo size={44} />
      <p className="mt-8 font-mono text-6xl font-black text-accent">404</p>
      <h1 className="mt-2 text-xl font-black text-white">
        This page is outside our coverage area
      </h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
        The match or page you&apos;re looking for doesn&apos;t exist — BetIQ
        won&apos;t invent one.
      </p>
      <Link href="/dashboard" className="btn-accent mt-8">
        BACK TO THE BOARD
      </Link>
    </div>
  );
}

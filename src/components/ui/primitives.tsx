import { cn } from "@/lib/utils";
import * as React from "react";

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("card p-4", className)} {...props} />;
}

export function CardTitle({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <h3
      className={cn(
        "text-sm font-bold uppercase tracking-wider text-slate-200",
        className
      )}
    >
      {children}
    </h3>
  );
}

type Tone = "green" | "amber" | "red" | "slate" | "blue" | "gold";

const tones: Record<Tone, string> = {
  green: "bg-accent-soft text-accent",
  amber: "bg-amber-500/15 text-amber-400",
  red: "bg-rose-500/15 text-rose-400",
  slate: "bg-white/5 text-muted",
  blue: "bg-sky-500/15 text-sky-400",
  gold: "bg-gold/15 text-gold",
};

export function Badge({
  tone = "slate",
  className,
  children,
}: {
  tone?: Tone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span className={cn("chip", tones[tone], className)}>{children}</span>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input {...props} className={`input-dark ${props.className ?? ""}`} />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-lg bg-white/5",
        className ?? "h-4 w-full"
      )}
    />
  );
}

export function Progress({
  value,
  tone = "accent",
}: {
  value: number;
  tone?: "accent" | "rose" | "amber";
}) {
  const bg =
    tone === "rose"
      ? "bg-rose-400"
      : tone === "amber"
        ? "bg-amber-400"
        : "bg-accent";
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
      <div
        className={`h-full rounded-full ${bg} transition-all`}
        style={{ width: `${Math.max(2, Math.min(100, value))}%` }}
      />
    </div>
  );
}

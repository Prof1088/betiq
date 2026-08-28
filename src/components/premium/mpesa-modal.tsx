"use client";

/** M-PESA payment modal (§67) — STK push + server-status polling (§68). */
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Smartphone, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/primitives";
import {
  WaitingView,
  SuccessView,
  FailedView,
} from "./modal-views";

type Stage = "form" | "sending" | "waiting" | "success" | "failed";

export function MpesaModal({
  open,
  onClose,
  priceLabel = "KSh 100",
}: {
  open: boolean;
  onClose: () => void;
  priceLabel?: string;
}) {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [stage, setStage] = useState<Stage>("form");
  const [error, setError] = useState<string | null>(null);
  const [premiumUntil, setPremiumUntil] = useState<string | null>(null);
  const [simulated, setSimulated] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(
    () => () => {
      if (pollRef.current) clearInterval(pollRef.current);
    },
    []
  );

  function stopPoll() {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = null;
  }

  function reset() {
    stopPoll();
    setStage("form");
    setError(null);
  }

  async function sendPush(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStage("sending");
    try {
      const res = await fetch("/api/payments/mpesa/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const j = (await res.json()) as {
        checkoutRequestId?: string;
        simulated?: boolean;
        error?: string;
      };
      if (!res.ok || !j.checkoutRequestId)
        throw new Error(j.error ?? "Could not start the payment");

      setSimulated(Boolean(j.simulated));
      setStage("waiting");

      // DEV MODE: auto-drive the real callback pipeline so the flow resolves
      if (j.simulated) {
        void fetch("/api/payments/mpesa/dev-confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            checkoutRequestId: j.checkoutRequestId,
            outcome: "success",
          }),
        }).catch(() => {});
      }

      let elapsed = 0;
      pollRef.current = setInterval(async () => {
        elapsed += 2.5;
        if (elapsed > 95) {
          stopPoll();
          setError("The request timed out. No payment was taken — please try again.");
          setStage("failed");
          return;
        }
        try {
          const s = await fetch(`/api/payments/mpesa/status/${j.checkoutRequestId}`);
          if (!s.ok) return;
          const st = (await s.json()) as { status: string; premiumUntil?: string | null };
          if (st.status === "SUCCESS") {
            stopPoll();
            setPremiumUntil(st.premiumUntil ?? null);
            setStage("success");
            router.refresh();
          } else if (st.status === "FAILED" || st.status === "CANCELLED") {
            stopPoll();
            setStage("failed");
          }
        } catch {
          /* keep polling */
        }
      }, 2500);
    } catch (err) {
      setStage("failed");
      setError(err instanceof Error ? err.message : "Payment failed");
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center">
      <div className="card w-full max-w-md p-6">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <h3 className="text-base font-black text-white">GET BETIQ PREMIUM</h3>
          <button onClick={onClose} className="text-muted hover:text-white" aria-label="Close">✕</button>
        </div>

        <p className="mt-3 text-center">
          <span className="text-3xl font-black text-accent">{priceLabel}</span>
          <span className="ml-2 text-xs font-semibold uppercase tracking-wide text-muted">
            7 days access
          </span>
        </p>

        {simulated && stage === "waiting" && (
          <p className="mt-3 rounded-lg bg-amber-500/10 px-3 py-2 text-center text-[11px] font-bold text-amber-300">
            DEV MODE · simulated environment — confirm through the dev endpoint.
          </p>
        )}

        {(stage === "form" || stage === "sending") && (
          <form onSubmit={sendPush} className="mt-5">
            <label className="label-xs block">Enter M-PESA Number</label>
            <Input
              type="tel"
              required
              inputMode="tel"
              autoFocus
              disabled={stage === "sending"}
              placeholder="+254 7XX XXX XXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            {error && stage === "form" && (
              <p className="mt-2 rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </p>
            )}
            <Button type="submit" className="mt-4 w-full" size="lg" disabled={stage === "sending"}>
              {stage === "sending" ? (
                <><Loader2 size={18} className="animate-spin" /> SENDING…</>
              ) : (
                <><Smartphone size={18} /> SEND STK PUSH</>
              )}
            </Button>
            <p className="mt-3 text-center text-[11px] leading-relaxed text-muted">
              You will receive an M-PESA prompt on your phone. Secure payment via
              M-PESA. Premium activates only after Safaricom confirms on our servers.
            </p>
          </form>
        )}

        {stage === "waiting" && <WaitingView phone={phone} onCancel={reset} />}
        {stage === "success" && (
          <SuccessView
            premiumUntil={premiumUntil}
            onDone={() => {
              onClose();
              router.push("/dashboard");
              router.refresh();
            }}
          />
        )}
        {stage === "failed" && <FailedView error={error} onRetry={reset} />}
      </div>
    </div>
  );
}

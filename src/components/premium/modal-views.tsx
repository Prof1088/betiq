/** M-PESA modal stage views (§67–68). */
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function WaitingView({ phone, onCancel }: { phone: string; onCancel: () => void }) {
  return (
    <div className="py-8 text-center">
      <Loader2 className="mx-auto animate-spin text-accent" size={30} />
      <h4 className="mt-4 font-black text-white">CHECK YOUR PHONE</h4>
      <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-muted">
        An M-PESA request was sent to <strong className="text-slate-200">{phone}</strong>.
        Enter your M-PESA PIN to complete payment.
      </p>
      <p className="mt-3 flex items-center justify-center gap-2 text-xs font-semibold text-accent">
        Waiting for confirmation…
      </p>
      <button onClick={onCancel} className="mt-5 text-xs text-muted underline hover:text-white">
        Cancel and close
      </button>
    </div>
  );
}

export function SuccessView({
  premiumUntil,
  onDone,
}: {
  premiumUntil: string | null;
  onDone: () => void;
}) {
  return (
    <div className="py-8 text-center">
      <CheckCircle2 className="mx-auto text-accent" size={44} />
      <h4 className="mt-3 text-lg font-black text-accent">PAYMENT SUCCESSFUL</h4>
      <p className="mt-2 text-sm text-muted">Welcome to BetIQ Premium.</p>
      {premiumUntil && (
        <p className="mt-1 text-sm text-slate-200">
          Access expires <strong>{new Date(premiumUntil).toDateString()}</strong>
        </p>
      )}
      <Button className="mt-6 w-full" onClick={onDone}>
        GO TO PREMIUM DASHBOARD
      </Button>
    </div>
  );
}

export function FailedView({
  error,
  onRetry,
}: {
  error?: string | null;
  onRetry: () => void;
}) {
  return (
    <div className="py-8 text-center">
      <XCircle className="mx-auto text-rose-400" size={42} />
      <h4 className="mt-3 font-black text-white">PAYMENT NOT COMPLETED</h4>
      <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-muted">
        {error ?? "We couldn't confirm your M-PESA payment. You have not been charged."}
      </p>
      <Button variant="outline" className="mt-6 w-full" onClick={onRetry}>
        TRY AGAIN
      </Button>
    </div>
  );
}

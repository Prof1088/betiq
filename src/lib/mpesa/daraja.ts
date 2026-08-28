/**
 * Safaricom Daraja adapter (§4–§5). Only this module talks to Daraja.
 * MPESA_ENVIRONMENT=simulated exists strictly for local development:
 * it returns synthetic request IDs but the confirmation path STILL runs
 * through the real callback processor (no silent fake success).
 */
import { env } from "@/lib/env";

let tokenCache: { token: string; expiresAt: number } | null = null;

export function isSimulated(): boolean {
  return env().MPESA_ENVIRONMENT === "simulated";
}

function apiBase(): string {
  return env().MPESA_ENVIRONMENT === "production"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";
}

export class DarajaError extends Error {}

async function oauthToken(): Promise<string> {
  const e = env();
  if (!e.MPESA_CONSUMER_KEY || !e.MPESA_CONSUMER_SECRET) {
    throw new DarajaError(
      "Daraja credentials missing (set MPESA_CONSUMER_KEY / MPESA_CONSUMER_SECRET)"
    );
  }
  if (tokenCache && tokenCache.expiresAt > Date.now()) return tokenCache.token;

  const cred = Buffer.from(
    `${e.MPESA_CONSUMER_KEY}:${e.MPESA_CONSUMER_SECRET}`
  ).toString("base64");
  const res = await fetch(
    `${apiBase()}/oauth/v1/generate?grant_type=client_credentials`,
    { headers: { Authorization: `Basic ${cred}` } }
  );
  if (!res.ok) throw new DarajaError(`Daraja auth failed (${res.status})`);
  const j = (await res.json()) as { access_token: string; expires_in: string };
  const ttl = (Number(j.expires_in) || 3599) * 1000 - 60_000;
  tokenCache = { token: j.access_token, expiresAt: Date.now() + ttl };
  return j.access_token;
}

/** yyyymmddhhmmss in Nairobi wall-clock (EAT, UTC+3, no DST). */
export function darajaTimestamp(d = new Date()): string {
  const n = new Date(d.getTime() + 3 * 3600_000);
  return (
    `${n.getUTCFullYear()}` +
    `${String(n.getUTCMonth() + 1).padStart(2, "0")}` +
    `${String(n.getUTCDate()).padStart(2, "0")}` +
    `${String(n.getUTCHours()).padStart(2, "0")}` +
    `${String(n.getUTCMinutes()).padStart(2, "0")}` +
    `${String(n.getUTCSeconds()).padStart(2, "0")}`
  );
}

export interface StkPushRequest {
  phone: string; // normalized 2547XXXXXXXX
  amountCents: number;
  accountReference: string;
  description: string;
  callbackUrl: string;
}

export interface StkPushResponse {
  merchantRequestId: string;
  checkoutRequestId: string;
  customerMessage?: string;
}

export async function stkPush(req: StkPushRequest): Promise<StkPushResponse> {
  if (isSimulated()) {
    const ts = Date.now();
    console.warn("[daraja] SIMULATED STK push — dev mode, no money moves");
    return {
      merchantRequestId: `SIMM-${ts}`,
      checkoutRequestId: `ws_CO_SIM_${ts}`,
      customerMessage: "DEV MODE: simulated M-PESA request created",
    };
  }

  const e = env();
  const token = await oauthToken();
  if (!e.MPESA_PASSKEY) throw new DarajaError("MPESA_PASSKEY missing");

  const ts = darajaTimestamp();
  const password = Buffer.from(
    `${e.MPESA_SHORTCODE}${e.MPESA_PASSKEY}${ts}`
  ).toString("base64");

  const body = {
    BusinessShortCode: e.MPESA_SHORTCODE,
    Password: password,
    Timestamp: ts,
    TransactionType: "CustomerPayBillOnline",
    Amount: Math.max(1, Math.round(req.amountCents / 100)),
    PartyA: req.phone,
    PartyB: e.MPESA_SHORTCODE,
    PhoneNumber: req.phone,
    CallBackURL: req.callbackUrl,
    AccountReference: req.accountReference.slice(0, 12),
    TransactionDesc: req.description.slice(0, 13),
  };

  const res = await fetch(`${apiBase()}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const j = (await res.json()) as Record<string, unknown>;
  if (
    !res.ok ||
    j.errorCode ||
    typeof j.CheckoutRequestID !== "string"
  ) {
    throw new DarajaError(
      (j.errorMessage as string) || `STK push failed (${res.status})`
    );
  }
  return {
    merchantRequestId: String(j.MerchantRequestID ?? ""),
    checkoutRequestId: j.CheckoutRequestID,
    customerMessage: j.CustomerMessage as string | undefined,
  };
}

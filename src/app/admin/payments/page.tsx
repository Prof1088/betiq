import Link from "next/link";
import { PaymentsTable } from "@/components/admin/widgets";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const DAY = 86400000;
const RANGES = ["today", "yesterday", "7d", "30d"] as const;

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; status?: string }>;
}) {
  const sp = await searchParams;
  const range = (RANGES.includes(sp.range as never) ? sp.range : "7d") as string;
  const status = sp.status ?? "";

  const now = new Date();
  let gte = new Date(now.getTime() - 7 * DAY);
  if (range === "today") {
    gte = new Date(now);
    gte.setHours(0, 0, 0, 0);
  } else if (range === "yesterday") {
    const y = new Date(now.getTime() - DAY);
    y.setHours(0, 0, 0, 0);
    gte = y;
  }

  const rows = await prisma.payment.findMany({
    where: {
      initiatedAt: { gte },
      ...(status ? { status: status as never } : {}),
    },
    orderBy: { initiatedAt: "desc" },
    take: 200,
    include: {
      user: { select: { email: true } },
      plan: { select: { code: true } },
    },
  });

  const visible =
    range === "yesterday"
      ? rows.filter((p) => p.initiatedAt < now)
      : rows;

  return (
    <>
      <h1 className="text-xl font-black text-white">M-PESA PAYMENTS</h1>

      <div className="mt-3 flex flex-wrap gap-2">
        {RANGES.map((r) => (
          <Link
            key={r}
            href={`/admin/payments?range=${r}${status ? `&status=${status}` : ""}`}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
              range === r
                ? "border-accent bg-accent-soft text-accent"
                : "border-line text-muted hover:text-white"
            }`}
          >
            {r.toUpperCase()}
          </Link>
        ))}
        <span className="mx-2 w-px bg-line" />
        {["", "SUCCESS", "PENDING", "FAILED"].map((s) => (
          <Link
            key={s || "all"}
            href={`/admin/payments?range=${range}${s ? `&status=${s}` : ""}`}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
              status === s
                ? "border-accent bg-accent-soft text-accent"
                : "border-line text-muted hover:text-white"
            }`}
          >
            {s || "ALL"}
          </Link>
        ))}
      </div>

      <div className="mt-4">
        <PaymentsTable
          rows={visible.map((p) => ({
            id: p.id,
            email: p.user.email,
            phoneMasked: p.phone.replace(/^(\d{6})\d+(\d{3})$/, "$1***$2"),
            amountKes: p.amountCents / 100,
            receipt: p.mpesaReceipt,
            status: p.status,
            planCode: p.plan.code,
            date: p.completedAt ?? p.initiatedAt,
          }))}
        />
      </div>
      <p className="mt-3 text-xs text-muted">
        Showing {visible.length} transaction(s). Phone numbers are partially
        masked in admin views for privacy.
      </p>
    </>
  );
}

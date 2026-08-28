/** Admin ops panels — data health & recent payments (self-fetching servers). */
import Link from "next/link";
import { Badge, Card } from "@/components/ui/primitives";
import { prisma } from "@/lib/db";

const KES = (cents?: number | null) =>
  `KSh ${Math.round((cents ?? 0) / 100).toLocaleString()}`;

export async function DataHealthPanel() {
  const logs = await prisma.dataSyncLog.findMany({
    orderBy: { startedAt: "desc" },
    take: 8,
  });
  return (
    <>
      <h2 className="label-xs mt-6">SPORTS DATA HEALTH</h2>
      <Card className="mt-2 divide-y divide-line p-0 text-xs">
        {logs.map((l) => (
          <div key={l.id} className="flex items-center gap-3 px-4 py-2">
            <Badge
              tone={l.status === "SUCCESS" ? "green" : l.status === "FAILED" ? "red" : "amber"}
            >
              {l.job}
            </Badge>
            <span className="text-muted">{l.provider}</span>
            <span className="ml-auto text-slate-300">{l.itemsProcessed} items</span>
            {l.error && (
              <span className="max-w-[220px] truncate text-rose-400">{l.error}</span>
            )}
            <span className="w-20 shrink-0 text-right text-muted">
              {new Date(l.startedAt).toLocaleTimeString()}
            </span>
          </div>
        ))}
        {logs.length === 0 && (
          <p className="px-4 py-3 text-muted">
            No sync runs yet — start the worker or trigger /api/cron.
          </p>
        )}
      </Card>
    </>
  );
}

export async function RecentPaymentsPanel() {
  const rows = await prisma.payment.findMany({
    orderBy: { initiatedAt: "desc" },
    take: 6,
    include: {
      user: { select: { email: true } },
      plan: { select: { code: true } },
    },
  });
  return (
    <>
      <h2 className="label-xs mt-6">RECENT M-PESA PAYMENTS</h2>
      <Card className="mt-2 overflow-x-auto p-0">
        <table className="w-full min-w-[540px] text-left text-xs">
          <thead className="border-b border-line text-muted">
            <tr>
              <th className="p-2.5 font-bold uppercase tracking-wider">User</th>
              <th className="p-2.5 font-bold uppercase tracking-wider">Amount</th>
              <th className="p-2.5 font-bold uppercase tracking-wider">Plan</th>
              <th className="p-2.5 font-bold uppercase tracking-wider">Receipt</th>
              <th className="p-2.5 font-bold uppercase tracking-wider">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((p) => (
              <tr key={p.id}>
                <td className="max-w-[180px] truncate p-2.5 text-slate-300">{p.user.email}</td>
                <td className="p-2.5 font-bold text-slate-200">{KES(p.amountCents)}</td>
                <td className="p-2.5 text-muted">{p.plan.code}</td>
                <td className="p-2.5 font-mono text-muted">{p.mpesaReceipt ?? "—"}</td>
                <td
                  className={`p-2.5 font-bold ${
                    p.status === "SUCCESS"
                      ? "text-accent"
                      : p.status === "PENDING"
                        ? "text-amber-400"
                        : "text-rose-400"
                  }`}
                >
                  {p.status}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="p-3 text-muted">No transactions yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
      <Link href="/admin/payments" className="mt-2 inline-block text-xs font-semibold text-accent hover:underline">
        All payments →
      </Link>
    </>
  );
}

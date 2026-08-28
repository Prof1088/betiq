/** Admin dashboard widgets (server-safe). */
import { Badge, Card } from "@/components/ui/primitives";

export const KES = (cents?: number | null) =>
  `KSh ${Math.round((cents ?? 0) / 100).toLocaleString()}`;

export function Stat({
  label, value, sub, tone,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "gold" | "accent";
}) {
  return (
    <Card className="py-3">
      <p className="label-xs">{label}</p>
      <p
        className={`mt-1 text-2xl font-black ${
          tone === "gold" ? "text-gold" : tone === "accent" ? "text-accent" : "text-white"
        }`}
      >
        {value}
      </p>
      {sub && <p className="mt-0.5 text-[11px] text-muted">{sub}</p>}
    </Card>
  );
}

export function PaymentsTable({
  rows,
}: {
  rows: {
    id: string;
    email: string;
    phoneMasked: string;
    amountKes: number;
    receipt: string | null;
    status: string;
    planCode: string;
    date: Date;
  }[];
}) {
  return (
    <Card className="overflow-x-auto p-0">
      <table className="w-full min-w-[680px] text-left text-xs">
        <thead className="border-b border-line text-muted">
          <tr>
            <th className="p-2.5 font-bold uppercase tracking-wider">User</th>
            <th className="p-2.5 font-bold uppercase tracking-wider">Phone</th>
            <th className="p-2.5 font-bold uppercase tracking-wider">Amount</th>
            <th className="p-2.5 font-bold uppercase tracking-wider">M-PESA receipt</th>
            <th className="p-2.5 font-bold uppercase tracking-wider">Plan</th>
            <th className="p-2.5 font-bold uppercase tracking-wider">Status</th>
            <th className="p-2.5 font-bold uppercase tracking-wider">Date</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="max-w-[180px] truncate p-2.5 text-slate-300">{r.email}</td>
              <td className="p-2.5 font-mono text-muted">{r.phoneMasked}</td>
              <td className="p-2.5 font-bold text-slate-200">{KES(r.amountKes * 100)}</td>
              <td className="p-2.5 font-mono text-muted">{r.receipt ?? "—"}</td>
              <td className="p-2.5 text-muted">{r.planCode}</td>
              <td className="p-2.5">
                <Badge
                  tone={
                    r.status === "SUCCESS" ? "green" : r.status === "PENDING" ? "amber" : "red"
                  }
                >
                  {r.status}
                </Badge>
              </td>
              <td className="p-2.5 text-muted">{r.date.toLocaleString()}</td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={7} className="p-3 text-center text-muted">
                No transactions in this range.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </Card>
  );
}

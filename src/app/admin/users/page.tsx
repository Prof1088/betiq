import Link from "next/link";
import { Badge, Card } from "@/components/ui/primitives";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const q = (await searchParams).q?.trim() ?? "";

  const users = await prisma.user.findMany({
    where: q
      ? {
          OR: [
            { email: { contains: q } },
            { profile: { fullName: { contains: q } } },
          ],
        }
      : {},
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      email: true,
      role: true,
      createdAt: true,
      lastLoginAt: true,
      ageConfirmedAt: true,
      referralCode: true,
      subscriptions: {
        where: { status: "ACTIVE", endDate: { gt: new Date() } },
        select: { endDate: true },
        take: 1,
      },
      _count: { select: { payments: true, slips: true, watchlists: true } },
    },
  });

  return (
    <>
      <h1 className="text-xl font-black text-white">USERS</h1>

      <form className="mt-3 flex max-w-md gap-2" action="/admin/users">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search email or name…"
          className="input-dark flex-1 !py-2"
        />
        <button type="submit" className="btn-outline !px-4 !py-2 text-xs">
          SEARCH
        </button>
      </form>

      <Card className="mt-4 overflow-x-auto p-0">
        <table className="w-full min-w-[720px] text-left text-xs">
          <thead className="border-b border-line bg-ink-800/60 text-muted">
            <tr>
              <th className="p-2.5 font-bold uppercase tracking-wider">Email</th>
              <th className="p-2.5 font-bold uppercase tracking-wider">Role</th>
              <th className="p-2.5 font-bold uppercase tracking-wider">Premium until</th>
              <th className="p-2.5 text-right font-bold uppercase tracking-wider">Payments</th>
              <th className="p-2.5 text-right font-bold uppercase tracking-wider">Slips</th>
              <th className="p-2.5 font-bold uppercase tracking-wider">18+</th>
              <th className="p-2.5 font-bold uppercase tracking-wider">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="max-w-[220px] truncate p-2.5 font-semibold text-slate-200">
                  {u.email}
                  {u.role === "ADMIN" && (
                    <Badge tone="gold" className="ml-2">ADMIN</Badge>
                  )}
                </td>
                <td className="p-2.5 text-muted">{u.role.toLowerCase()}</td>
                <td className="p-2.5">
                  {u.subscriptions[0] ? (
                    <span className="font-bold text-gold">
                      {u.subscriptions[0].endDate.toDateString()}
                    </span>
                  ) : (
                    <span className="text-muted">free</span>
                  )}
                </td>
                <td className="p-2.5 text-right text-slate-300">{u._count.payments}</td>
                <td className="p-2.5 text-right text-slate-300">{u._count.slips}</td>
                <td className="p-2.5">{u.ageConfirmedAt ? "✓" : "—"}</td>
                <td className="p-2.5 text-muted">{u.createdAt.toDateString()}</td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr><td colSpan={7} className="p-4 text-center text-muted">No users found.</td></tr>
            )}
          </tbody>
        </table>
      </Card>
    </>
  );
}

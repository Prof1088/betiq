import { prisma } from "@/lib/db";
import { currentUser, hasPremium } from "@/lib/auth/guards";
import { sportsProvider } from "@/lib/sports";
import { ShellClient } from "./shell-client";

/** Server shell: session, premium flag, unread count, demo banner. */
export async function AppShell({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const premium = user ? await hasPremium(user) : false;

  const unread = user
    ? await prisma.notification.count({
        where: { userId: user.id, readAt: null },
      })
    : 0;

  const provider = await sportsProvider();

  return (
    <ShellClient
      email={user?.email ?? null}
      role={user?.role ?? "USER"}
      premium={premium}
      unread={unread}
    >
      {provider.isDemo && (
        <div className="mb-4 flex items-center justify-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-center text-[11px] font-semibold text-amber-300">
          <span className="chip bg-amber-500/20 text-amber-300">DEMO DATA</span>
          Sports data is generated for development. Configure a provider
          (API-Football / football-data.org / Sportmonks) for live intelligence.
        </div>
      )}
      {children}
      <footer className="mt-12 border-t border-line pt-6 pb-4 text-center text-[11px] leading-relaxed text-muted">
        <p className="font-bold text-slate-400">BetIQ · AI SPORTS INTELLIGENCE</p>
        <p className="mt-1">
          Don&apos;t Guess. Analyze. — Analysis is informational. No prediction
          is guaranteed. Gambling involves financial risk.
        </p>
        <p className="mt-1">
          18+ only · Never bet money you cannot afford to lose ·{" "}
          <a className="underline hover:text-accent" href="/how-it-works">
            How BetIQ works
          </a>{" "}
          ·{" "}
          <a className="underline hover:text-accent" href="/performance">
            Transparent performance
          </a>
        </p>
      </footer>
    </ShellClient>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BookmarkX } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, Badge } from "@/components/ui/primitives";
import { dateLabel, timeLabel } from "@/lib/utils";

interface Item {
  id: string;
  fixtureId: string;
  match: string;
  league: string;
  kickoffAt: string;
  status: string;
}

export default function WatchlistPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/watchlist");
    if (res.ok) {
      const j = (await res.json()) as { items: Item[] };
      setItems(j.items);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function remove(id: string) {
    await fetch(`/api/watchlist?id=${id}`, { method: "DELETE" });
    void load();
  }

  return (
    <AppShell>
      <h1 className="text-xl font-black text-white">WATCHLIST</h1>
      <p className="mt-0.5 text-sm text-muted">
        Matches you&apos;re tracking. Premium alerts fire before kickoff on
        watched fixtures.
      </p>

      <div className="mt-4 space-y-2">
        {!loaded && <Card className="text-sm text-muted">Loading…</Card>}
        {loaded && items.length === 0 && (
          <Card className="text-sm text-muted">
            Nothing saved yet — tap the bookmark on any{" "}
            <Link href="/fixtures" className="font-semibold text-accent hover:underline">
              fixture
            </Link>{" "}
            to track it.
          </Card>
        )}
        {items.map((w) => (
          <div key={w.id} className="card flex items-center gap-3 p-3">
            <Link href={`/matches/${w.fixtureId}`} className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">{w.match}</p>
              <p className="truncate text-[11px] text-muted">
                {w.league} · {dateLabel(w.kickoffAt)} {timeLabel(w.kickoffAt)}
              </p>
            </Link>
            {w.status === "LIVE" && <Badge tone="red">LIVE</Badge>}
            <button
              onClick={() => void remove(w.id)}
              className="rounded-lg p-2 text-muted transition hover:text-rose-400"
              aria-label="Remove"
            >
              <BookmarkX size={17} />
            </button>
          </div>
        ))}
      </div>
    </AppShell>
  );
}

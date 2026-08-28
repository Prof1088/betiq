"use client";

import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/primitives";
import { timeLabel } from "@/lib/utils";

interface Notif {
  id: string;
  type: string;
  title: string;
  body: string;
  linkUrl?: string | null;
  readAt?: string | null;
  createdAt: string;
}

export default function NotificationsPage() {
  const [items, setItems] = useState<Notif[]>([]);
  const [loaded, setLoaded] = useState(false);

  async function load() {
    const res = await fetch("/api/notifications");
    if (res.ok) {
      const j = (await res.json()) as { items: Notif[] };
      setItems(j.items);
    }
    setLoaded(true);
    // mark all read after viewing
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    });
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <AppShell>
      <h1 className="flex items-center gap-2 text-xl font-black text-white">
        <Bell size={20} /> NOTIFICATIONS
      </h1>

      <div className="mt-4 space-y-2">
        {!loaded && <Card className="text-sm text-muted">Loading…</Card>}
        {loaded && items.length === 0 && (
          <Card className="text-sm text-muted">
            No notifications yet. Premium alerts fire when the daily board is
            ready and when signals land.
          </Card>
        )}
        {items.map((n) => (
          <Card key={n.id} className={n.readAt ? "" : "border-accent/40"}>
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-bold text-white">{n.title}</p>
              <span className="shrink-0 text-[10px] text-muted">{timeLabel(n.createdAt)}</span>
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">{n.body}</p>
            {n.linkUrl && (
              <a href={n.linkUrl} className="mt-1 inline-block text-xs font-semibold text-accent hover:underline">
                Open →
              </a>
            )}
          </Card>
        ))}
      </div>
    </AppShell>
  );
}

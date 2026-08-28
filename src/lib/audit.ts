import { prisma } from "@/lib/db";

type AuditInput = {
  actorUserId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  meta?: Record<string, unknown>;
  ip?: string | null;
};

/** Fire-and-forget audit trail — never breaks the primary flow. */
export function logAudit(input: AuditInput): void {
  void prisma.auditLog
    .create({
      data: {
        actorUserId: input.actorUserId ?? undefined,
        action: input.action,
        entity: input.entity,
        entityId: input.entityId ?? undefined,
        meta: (input.meta ?? undefined) as never,
        ip: input.ip ?? undefined,
      },
    })
    .catch((e) => console.error("[audit] failed:", e?.message ?? e));
}

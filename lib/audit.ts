import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

interface AuditEntry {
  userId: string | null;
  action: string;
  entityType: string;
  recordId?: string | null;
  metadata?: Prisma.InputJsonValue;
}

export async function writeAuditLog(entry: AuditEntry): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId: entry.userId,
        action: entry.action,
        entityType: entry.entityType,
        recordId: entry.recordId ?? null,
        metadata: entry.metadata ?? undefined,
      },
    });
  } catch (err) {
    // Do not leak PII; log only action metadata error message.
    console.error("Failed to write audit log:", entry.action, err instanceof Error ? err.message : err);
  }
}

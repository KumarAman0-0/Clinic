import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const authResult = await requireStaff(["admin"]);
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status }
    );
  }

  const logs = await prisma.auditLog.findMany({
    take: 100,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      action: true,
      entityType: true,
      recordId: true,
      metadata: true,
      createdAt: true,
      user: {
        select: { name: true, email: true, role: true },
      },
    },
  });

  return NextResponse.json({
    logs: logs.map((l) => ({
      id: l.id,
      action: l.action,
      entityType: l.entityType,
      recordId: l.recordId,
      metadata: l.metadata,
      createdAt: l.createdAt.toISOString(),
      actorName: l.user?.name || "System",
      actorRole: l.user?.role || null,
    })),
  });
}

import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import {
  isPrismaUniqueViolation,
  mapApiStatusToDb,
  mapDbStatusToApi,
} from "@/lib/security";
import {
  formatZodErrors,
  updateAppointmentStatusSchema,
} from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireStaff(["admin", "receptionist"]);
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status }
    );
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = updateAppointmentStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid appointment status.",
        fields: formatZodErrors(parsed.error),
      },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.appointment.findUnique({
      where: { id },
      select: { id: true, status: true, doctorId: true, tokenNo: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Appointment not found." },
        { status: 404 }
      );
    }

    const nextDbStatus = mapApiStatusToDb(parsed.data.status);
    const updated = await prisma.appointment.update({
      where: { id },
      data: { status: nextDbStatus },
      select: { id: true, status: true, tokenNo: true },
    });

    await writeAuditLog({
      userId: authResult.user.id,
      action: "appointment.status_updated",
      entityType: "appointment",
      recordId: updated.id,
      metadata: {
        fromStatus: mapDbStatusToApi(existing.status),
        toStatus: mapDbStatusToApi(updated.status),
        tokenNo: updated.tokenNo,
      },
    });

    return NextResponse.json({
      appointment: {
        id: updated.id,
        status: mapDbStatusToApi(updated.status),
        tokenNo: updated.tokenNo,
      },
    });
  } catch (err) {
    if (isPrismaUniqueViolation(err)) {
      return NextResponse.json(
        {
          error:
            "Cannot restore this cancelled appointment because another patient has booked that slot.",
        },
        { status: 409 }
      );
    }
    console.error(
      "PATCH /api/admin/appointments/[id] error:",
      err instanceof Error ? err.message : err
    );
    return NextResponse.json(
      { error: "Unable to update appointment status." },
      { status: 500 }
    );
  }
}

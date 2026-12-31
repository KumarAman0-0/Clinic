import { NextRequest, NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import {
  BookingError,
  createAppointmentTransaction,
  findNextWalkInSlot,
} from "@/lib/booking";
import { prisma } from "@/lib/db";
import { mapDbStatusToApi } from "@/lib/security";
import {
  dateStringToDbDate,
  formatIstDate,
  formatIstTime,
  getIstDateString,
  isValidDateString,
} from "@/lib/slots";
import { createWalkInSchema, formatZodErrors } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const authResult = await requireStaff(["admin", "receptionist"]);
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status }
    );
  }

  const { searchParams } = new URL(request.url);
  const rawDate = searchParams.get("date")?.trim();
  const dateStr = rawDate || getIstDateString(new Date());
  const doctorId = searchParams.get("doctorId")?.trim() || undefined;

  if (!isValidDateString(dateStr)) {
    return NextResponse.json(
      { error: "date query parameter must be YYYY-MM-DD." },
      { status: 400 }
    );
  }

  try {
    const tokenDate = dateStringToDbDate(dateStr);
    const appointments = await prisma.appointment.findMany({
      where: {
        tokenDate,
        ...(doctorId ? { doctorId } : {}),
      },
      orderBy: [{ tokenNo: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        doctorId: true,
        patientName: true,
        phone: true,
        slotStart: true,
        tokenNo: true,
        source: true,
        status: true,
        consentAt: true,
        createdAt: true,
        doctor: { select: { name: true } },
      },
    });

    return NextResponse.json({
      date: dateStr,
      appointments: appointments.map((a) => ({
        id: a.id,
        doctorId: a.doctorId,
        doctorName: a.doctor.name,
        patientName: a.patientName,
        phone: a.phone,
        slotStartUtc: a.slotStart.toISOString(),
        slotDateLabel: formatIstDate(a.slotStart),
        slotTimeLabel: formatIstTime(a.slotStart),
        tokenNo: a.tokenNo,
        source: a.source,
        status: mapDbStatusToApi(a.status),
        consentAt: a.consentAt?.toISOString() ?? null,
        createdAt: a.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    console.error(
      "GET /api/admin/appointments error:",
      err instanceof Error ? err.message : err
    );
    return NextResponse.json(
      { error: "Unable to load appointments." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const authResult = await requireStaff(["admin", "receptionist"]);
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = createWalkInSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Please check the walk-in fields.",
        fields: formatZodErrors(parsed.error),
      },
      { status: 400 }
    );
  }

  try {
    const targetDateStr = parsed.data.date || getIstDateString(new Date());
    const slotStart = parsed.data.slotStart
      ? new Date(parsed.data.slotStart)
      : await findNextWalkInSlot(parsed.data.doctorId, targetDateStr);

    const created = await createAppointmentTransaction({
      doctorId: parsed.data.doctorId,
      patientName: parsed.data.patientName,
      phone: parsed.data.phone,
      slotStart,
      source: "walk_in",
      consentAt: new Date(),
    });

    await writeAuditLog({
      userId: authResult.user.id,
      action: "appointment.walk_in_created",
      entityType: "appointment",
      recordId: created.id,
      metadata: {
        doctorId: created.doctorId,
        tokenNo: created.tokenNo,
        tokenDate: created.tokenDate,
      },
    });

    return NextResponse.json({ appointment: created }, { status: 201 });
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error(
      "POST /api/admin/appointments error:",
      err instanceof Error ? err.message : err
    );
    return NextResponse.json(
      { error: "Unable to create walk-in appointment." },
      { status: 500 }
    );
  }
}

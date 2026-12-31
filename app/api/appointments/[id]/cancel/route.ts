import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  checkRateLimit,
  getClientIp,
  verifyCancelKey,
} from "@/lib/security";
import { formatIstDate, formatIstTime } from "@/lib/slots";
import {
  cancelAppointmentSchema,
  formatZodErrors,
} from "@/lib/validation";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const clientIp = getClientIp(request);

  const rl = checkRateLimit(`cancel:${clientIp}`, 20, 600);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = cancelAppointmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid cancellation key.",
        fields: formatZodErrors(parsed.error),
      },
      { status: 400 }
    );
  }

  try {
    const appointment = await prisma.appointment.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        cancelKey: true,
        tokenNo: true,
        slotStart: true,
        doctor: { select: { name: true } },
      },
    });

    if (!appointment || !verifyCancelKey(parsed.data.cancelKey, appointment.cancelKey)) {
      return NextResponse.json(
        { error: "Invalid cancellation link." },
        { status: 403 }
      );
    }

    if (appointment.status === "cancelled") {
      return NextResponse.json({
        appointment: {
          id: appointment.id,
          tokenNo: appointment.tokenNo,
          doctorName: appointment.doctor.name,
          slotDateLabel: formatIstDate(appointment.slotStart),
          slotTimeLabel: formatIstTime(appointment.slotStart),
          status: "cancelled",
          alreadyCancelled: true,
        },
      });
    }

    if (appointment.status === "done" || appointment.status === "arrived") {
      return NextResponse.json(
        {
          error:
            "This appointment has already been checked in or completed and cannot be cancelled online.",
        },
        { status: 409 }
      );
    }

    const updated = await prisma.appointment.update({
      where: { id: appointment.id },
      data: { status: "cancelled" },
      select: { id: true, tokenNo: true, slotStart: true },
    });

    return NextResponse.json({
      appointment: {
        id: updated.id,
        tokenNo: updated.tokenNo,
        doctorName: appointment.doctor.name,
        slotDateLabel: formatIstDate(updated.slotStart),
        slotTimeLabel: formatIstTime(updated.slotStart),
        status: "cancelled",
        alreadyCancelled: false,
      },
    });
  } catch (err) {
    console.error(
      "POST /api/appointments/[id]/cancel error:",
      err instanceof Error ? err.message : err
    );
    return NextResponse.json(
      { error: "Unable to cancel appointment right now." },
      { status: 500 }
    );
  }
}

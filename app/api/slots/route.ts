import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  CLINIC_TIMEZONE,
  dateStringToDbDate,
  generateAvailableSlots,
  getIstDayBoundsUtc,
  isValidDateString,
} from "@/lib/slots";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const doctorId = searchParams.get("doctorId")?.trim() || "";
  const dateStr = searchParams.get("date")?.trim() || "";

  if (!doctorId) {
    return NextResponse.json(
      { error: "doctorId query parameter is required." },
      { status: 400 }
    );
  }
  if (!isValidDateString(dateStr)) {
    return NextResponse.json(
      { error: "date query parameter must be a valid YYYY-MM-DD date." },
      { status: 400 }
    );
  }

  try {
    const doctor = await prisma.doctor.findUnique({
      where: { id: doctorId },
      select: {
        id: true,
        active: true,
        schedules: {
          select: {
            weekday: true,
            startTime: true,
            endTime: true,
            slotMinutes: true,
          },
        },
      },
    });

    if (!doctor || !doctor.active) {
      return NextResponse.json({ error: "Doctor not found." }, { status: 404 });
    }

    const dbDate = dateStringToDbDate(dateStr);
    const { startUtc, endUtc } = getIstDayBoundsUtc(dateStr);

    const [leave, activeAppointments] = await Promise.all([
      prisma.leave.findUnique({
        where: { doctorId_date: { doctorId, date: dbDate } },
        select: { id: true, reason: true },
      }),
      prisma.appointment.findMany({
        where: {
          doctorId,
          slotStart: { gte: startUtc, lt: endUtc },
          status: { not: "cancelled" },
        },
        select: { slotStart: true },
      }),
    ]);

    const slots = generateAvailableSlots({
      dateStr,
      schedules: doctor.schedules,
      isOnLeave: Boolean(leave),
      bookedSlotStartsUtc: activeAppointments.map((a) => a.slotStart),
      now: new Date(),
    });

    return NextResponse.json({
      doctorId,
      date: dateStr,
      timezone: CLINIC_TIMEZONE,
      onLeave: Boolean(leave),
      leaveReason: leave?.reason || null,
      slots,
    });
  } catch (err) {
    console.error("GET /api/slots error:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Unable to load available slots right now." },
      { status: 500 }
    );
  }
}

import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import {
  dateStringToDbDate,
  dbDateToDateString,
  timeToMinutes,
} from "@/lib/slots";
import { formatZodErrors, updateScheduleSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const authResult = await requireStaff(["admin"]);
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status }
    );
  }

  const doctorId = new URL(request.url).searchParams.get("doctorId")?.trim();

  try {
    const doctors = await prisma.doctor.findMany({
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, active: true },
    });

    const targetId = doctorId || doctors[0]?.id;
    if (!targetId) {
      return NextResponse.json({
        doctors: [],
        doctorId: null,
        schedules: [],
        leaves: [],
      });
    }

    const [schedules, leaves] = await Promise.all([
      prisma.schedule.findMany({
        where: { doctorId: targetId },
        orderBy: [{ weekday: "asc" }, { startTime: "asc" }],
      }),
      prisma.leave.findMany({
        where: { doctorId: targetId },
        orderBy: { date: "asc" },
      }),
    ]);

    return NextResponse.json({
      doctors,
      doctorId: targetId,
      schedules: schedules.map((s) => ({
        id: s.id,
        weekday: s.weekday,
        startTime: s.startTime,
        endTime: s.endTime,
        slotMinutes: s.slotMinutes,
      })),
      leaves: leaves.map((l) => ({
        id: l.id,
        date: dbDateToDateString(l.date),
        reason: l.reason || "",
      })),
    });
  } catch (err) {
    console.error(
      "GET /api/admin/schedule error:",
      err instanceof Error ? err.message : err
    );
    return NextResponse.json(
      { error: "Unable to load schedule." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const authResult = await requireStaff(["admin"]);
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

  const parsed = updateScheduleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid schedule or leave data.",
        fields: formatZodErrors(parsed.error),
      },
      { status: 400 }
    );
  }

  // Check for overlapping shifts on the same weekday
  for (let weekday = 0; weekday <= 6; weekday++) {
    const windows = parsed.data.schedules
      .filter((w) => w.weekday === weekday)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
    for (let i = 1; i < windows.length; i++) {
      if (timeToMinutes(windows[i].startTime) < timeToMinutes(windows[i - 1].endTime)) {
        return NextResponse.json(
          { error: "Schedule windows on the same day must not overlap." },
          { status: 400 }
        );
      }
    }
  }

  try {
    const doctor = await prisma.doctor.findUnique({
      where: { id: parsed.data.doctorId },
      select: { id: true },
    });
    if (!doctor) {
      return NextResponse.json({ error: "Doctor not found." }, { status: 404 });
    }

    // Deduplicate leave dates
    const leaveMap = new Map<string, string | null>();
    for (const l of parsed.data.leaves) {
      leaveMap.set(l.date, l.reason?.trim() || null);
    }

    await prisma.$transaction(async (tx) => {
      await tx.schedule.deleteMany({ where: { doctorId: doctor.id } });
      if (parsed.data.schedules.length > 0) {
        await tx.schedule.createMany({
          data: parsed.data.schedules.map((s) => ({
            doctorId: doctor.id,
            weekday: s.weekday,
            startTime: s.startTime,
            endTime: s.endTime,
            slotMinutes: s.slotMinutes,
          })),
        });
      }

      await tx.leave.deleteMany({ where: { doctorId: doctor.id } });
      if (leaveMap.size > 0) {
        await tx.leave.createMany({
          data: Array.from(leaveMap.entries()).map(([dateStr, reason]) => ({
            doctorId: doctor.id,
            date: dateStringToDbDate(dateStr),
            reason,
          })),
        });
      }
    });

    await writeAuditLog({
      userId: authResult.user.id,
      action: "schedule.updated",
      entityType: "doctor",
      recordId: doctor.id,
      metadata: {
        windowCount: parsed.data.schedules.length,
        leaveCount: leaveMap.size,
      },
    });

    revalidatePath("/");
    revalidatePath("/doctors");
    revalidatePath("/appointment");
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(
      "PUT /api/admin/schedule error:",
      err instanceof Error ? err.message : err
    );
    return NextResponse.json(
      { error: "Unable to save schedule." },
      { status: 500 }
    );
  }
}

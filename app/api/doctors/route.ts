import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const doctors = await prisma.doctor.findMany({
      where: { active: true },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        qualification: true,
        speciality: true,
        council: true,
        regNumber: true,
        fee: true,
        bio: true,
        schedules: {
          orderBy: [{ weekday: "asc" }, { startTime: "asc" }],
          select: {
            weekday: true,
            startTime: true,
            endTime: true,
            slotMinutes: true,
          },
        },
      },
    });
    return NextResponse.json({ doctors });
  } catch (err) {
    console.error("GET /api/doctors error:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Unable to load doctors right now." },
      { status: 500 }
    );
  }
}

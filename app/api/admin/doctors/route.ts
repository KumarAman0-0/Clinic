import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { formatZodErrors, updateDoctorSchema } from "@/lib/validation";

export async function GET() {
  const authResult = await requireStaff(["admin"]);
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status }
    );
  }

  const doctors = await prisma.doctor.findMany({
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ doctors });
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

  const parsed = updateDoctorSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check doctor fields.", fields: formatZodErrors(parsed.error) },
      { status: 400 }
    );
  }

  try {
    const doctor = await prisma.doctor.update({
      where: { id: parsed.data.id },
      data: {
        name: parsed.data.name,
        qualification: parsed.data.qualification,
        speciality: parsed.data.speciality,
        council: parsed.data.council,
        regNumber: parsed.data.regNumber,
        fee: parsed.data.fee ?? null,
        bio: parsed.data.bio ?? null,
      },
    });

    await writeAuditLog({
      userId: authResult.user.id,
      action: "doctor.updated",
      entityType: "doctor",
      recordId: doctor.id,
    });

    revalidatePath("/");
    revalidatePath("/doctors");
    revalidatePath("/appointment");
    return NextResponse.json({ doctor });
  } catch {
    return NextResponse.json({ error: "Doctor not found." }, { status: 404 });
  }
}

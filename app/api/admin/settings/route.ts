import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { PLACEHOLDER_CLINIC_SETTINGS } from "@/lib/content";
import { prisma } from "@/lib/db";
import { formatZodErrors, updateSettingsSchema } from "@/lib/validation";

export async function GET() {
  const authResult = await requireStaff(["admin"]);
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status }
    );
  }

  const settings = await prisma.clinicSettings.findUnique({ where: { id: 1 } });
  return NextResponse.json({
    settings: settings ?? { id: 1, ...PLACEHOLDER_CLINIC_SETTINGS },
  });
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

  const parsed = updateSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check clinic settings fields.", fields: formatZodErrors(parsed.error) },
      { status: 400 }
    );
  }

  const settings = await prisma.clinicSettings.upsert({
    where: { id: 1 },
    update: {
      name: parsed.data.name,
      address: parsed.data.address,
      phone: parsed.data.phone,
      whatsapp: parsed.data.whatsapp,
      email: parsed.data.email,
      cmoRegNumber: parsed.data.cmoRegNumber,
      mapUrl: parsed.data.mapUrl,
      timingsSummary: parsed.data.timingsSummary,
      privacyRetentionPeriod: parsed.data.privacyRetentionPeriod,
      grievanceContact: parsed.data.grievanceContact,
    },
    create: {
      id: 1,
      name: parsed.data.name,
      address: parsed.data.address,
      phone: parsed.data.phone,
      whatsapp: parsed.data.whatsapp,
      email: parsed.data.email,
      cmoRegNumber: parsed.data.cmoRegNumber,
      mapUrl: parsed.data.mapUrl,
      timingsSummary: parsed.data.timingsSummary,
      privacyRetentionPeriod: parsed.data.privacyRetentionPeriod,
      grievanceContact: parsed.data.grievanceContact,
    },
  });

  await writeAuditLog({
    userId: authResult.user.id,
    action: "settings.updated",
    entityType: "clinic_settings",
    recordId: "1",
  });

  revalidatePath("/", "layout");
  return NextResponse.json({ settings });
}

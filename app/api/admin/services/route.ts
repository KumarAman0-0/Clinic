import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { formatZodErrors, serviceInputSchema } from "@/lib/validation";

export async function GET() {
  const authResult = await requireStaff(["admin"]);
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status }
    );
  }

  const services = await prisma.service.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return NextResponse.json({ services });
}

export async function POST(request: Request) {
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

  const parsed = serviceInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid service details.", fields: formatZodErrors(parsed.error) },
      { status: 400 }
    );
  }

  const service = await prisma.service.create({
    data: {
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      fee: parsed.data.fee ?? null,
      active: parsed.data.active,
      sortOrder: parsed.data.sortOrder,
    },
  });

  await writeAuditLog({
    userId: authResult.user.id,
    action: "service.created",
    entityType: "service",
    recordId: service.id,
    metadata: { name: service.name },
  });

  revalidatePath("/");
  revalidatePath("/services");
  return NextResponse.json({ service }, { status: 201 });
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

  const parsed = serviceInputSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return NextResponse.json(
      {
        error: "Service ID and valid fields are required.",
        fields: parsed.success ? undefined : formatZodErrors(parsed.error),
      },
      { status: 400 }
    );
  }

  try {
    const service = await prisma.service.update({
      where: { id: parsed.data.id },
      data: {
        name: parsed.data.name,
        description: parsed.data.description ?? null,
        fee: parsed.data.fee ?? null,
        active: parsed.data.active,
        sortOrder: parsed.data.sortOrder,
      },
    });

    await writeAuditLog({
      userId: authResult.user.id,
      action: "service.updated",
      entityType: "service",
      recordId: service.id,
      metadata: { name: service.name, active: service.active },
    });

    revalidatePath("/");
    revalidatePath("/services");
    return NextResponse.json({ service });
  } catch {
    return NextResponse.json({ error: "Service not found." }, { status: 404 });
  }
}

export async function DELETE(request: NextRequest) {
  const authResult = await requireStaff(["admin"]);
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status }
    );
  }

  const id = new URL(request.url).searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "Service id is required." }, { status: 400 });
  }

  try {
    await prisma.service.delete({ where: { id } });
    await writeAuditLog({
      userId: authResult.user.id,
      action: "service.deleted",
      entityType: "service",
      recordId: id,
    });
    revalidatePath("/");
    revalidatePath("/services");
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Service not found." }, { status: 404 });
  }
}

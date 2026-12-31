import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { isPrismaUniqueViolation } from "@/lib/security";
import {
  createStaffSchema,
  formatZodErrors,
  updateStaffSchema,
} from "@/lib/validation";

export async function GET() {
  const authResult = await requireStaff(["admin"]);
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status }
    );
  }

  const staff = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      active: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ staff });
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

  const parsed = createStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check staff account fields.", fields: formatZodErrors(parsed.error) },
      { status: 400 }
    );
  }

  try {
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const created = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        passwordHash,
        role: parsed.data.role,
        active: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        active: true,
        createdAt: true,
      },
    });

    await writeAuditLog({
      userId: authResult.user.id,
      action: "staff.created",
      entityType: "user",
      recordId: created.id,
      metadata: { role: created.role },
    });

    return NextResponse.json({ user: created }, { status: 201 });
  } catch (err) {
    if (isPrismaUniqueViolation(err)) {
      return NextResponse.json(
        { error: "A staff account with that email already exists." },
        { status: 409 }
      );
    }
    console.error(
      "POST /api/admin/staff error:",
      err instanceof Error ? err.message : err
    );
    return NextResponse.json(
      { error: "Unable to create staff account." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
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

  const parsed = updateStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid staff update.", fields: formatZodErrors(parsed.error) },
      { status: 400 }
    );
  }

  const target = await prisma.user.findUnique({
    where: { id: parsed.data.id },
    select: { id: true, role: true, active: true },
  });
  if (!target) {
    return NextResponse.json({ error: "Staff account not found." }, { status: 404 });
  }

  if (target.id === authResult.user.id) {
    if (parsed.data.active === false) {
      return NextResponse.json(
        { error: "You cannot deactivate your own account." },
        { status: 400 }
      );
    }
    if (parsed.data.role && parsed.data.role !== "admin") {
      return NextResponse.json(
        { error: "You cannot remove your own admin role." },
        { status: 400 }
      );
    }
  }

  const dataToUpdate: {
    role?: "admin" | "receptionist";
    active?: boolean;
    passwordHash?: string;
  } = {};

  if (parsed.data.role !== undefined) dataToUpdate.role = parsed.data.role;
  if (parsed.data.active !== undefined) dataToUpdate.active = parsed.data.active;
  if (parsed.data.password) {
    dataToUpdate.passwordHash = await bcrypt.hash(parsed.data.password, 12);
  }

  const updated = await prisma.user.update({
    where: { id: target.id },
    data: dataToUpdate,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      active: true,
      createdAt: true,
    },
  });

  await writeAuditLog({
    userId: authResult.user.id,
    action: "staff.updated",
    entityType: "user",
    recordId: updated.id,
    metadata: {
      role: updated.role,
      active: updated.active,
      passwordReset: Boolean(parsed.data.password),
    },
  });

  return NextResponse.json({ user: updated });
}

import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { DashboardClient } from "@/components/admin/DashboardClient";
import { requireStaff } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const authResult = await requireStaff(["admin", "receptionist"]);
  if (!authResult.ok) {
    redirect("/admin/login");
  }

  const doctors = await prisma.doctor.findMany({
    where: { active: true },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true },
  });

  return (
    <div>
      <AdminNav userName={authResult.user.name} role={authResult.user.role} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Daily Appointments
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            View tokens by date, register walk-ins, and update patient status.
          </p>
        </div>
        <DashboardClient doctors={doctors} />
      </main>
    </div>
  );
}

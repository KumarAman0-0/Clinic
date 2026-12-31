import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { SettingsClient } from "@/components/admin/SettingsClient";
import { requireStaff } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const authResult = await requireStaff(["admin", "receptionist"]);
  if (!authResult.ok) {
    redirect("/admin/login");
  }
  if (authResult.user.role !== "admin") {
    redirect("/admin/dashboard");
  }

  return (
    <div>
      <AdminNav userName={authResult.user.name} role={authResult.user.role} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Clinic Settings &amp; Audit Log
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Manage clinic details, CMO registration number, doctor profile,
            services, fees, staff accounts, and review activity logs.
          </p>
        </div>
        <SettingsClient currentUserId={authResult.user.id} />
      </main>
    </div>
  );
}

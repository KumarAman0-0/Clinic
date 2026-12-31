import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { ScheduleEditor } from "@/components/admin/ScheduleEditor";
import { requireStaff } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminSchedulePage() {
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
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Schedule &amp; Leave Days
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Configure weekly outpatient hours (IST) and holiday/leave dates.
          </p>
        </div>
        <ScheduleEditor />
      </main>
    </div>
  );
}

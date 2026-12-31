import type { Metadata } from "next";
import { CancelAppointmentClient } from "@/components/booking/CancelAppointmentClient";

export const metadata: Metadata = {
  title: "Cancel Appointment",
  description: "Cancel your outpatient appointment token using your private link.",
};

export const dynamic = "force-dynamic";

export default async function CancelAppointmentPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; key?: string }>;
}) {
  const params = await searchParams;
  return (
    <div className="mx-auto max-w-xl px-4 py-14 sm:px-6">
      <h1 className="font-display text-3xl leading-[1.08] tracking-[-0.015em] text-ink sm:text-4xl">
        Cancel appointment
      </h1>
      <p className="mt-2 text-sm text-ink-muted">
        Use your private cancellation link to cancel an upcoming token booking.
      </p>
      <div className="mt-6">
        <CancelAppointmentClient
          appointmentId={params.id || ""}
          cancelKey={params.key || ""}
        />
      </div>
    </div>
  );
}

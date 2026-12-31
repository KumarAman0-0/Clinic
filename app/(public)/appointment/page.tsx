import type { Metadata } from "next";
import { BookingForm } from "@/components/booking/BookingForm";
import { getActiveDoctors, getClinicSettings } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Book a Visit",
  description:
    "Book an outpatient appointment token online by selecting a doctor, date, and free IST time slot.",
};

export const dynamic = "force-dynamic";

export default async function AppointmentPage({
  searchParams,
}: {
  searchParams: Promise<{ doctorId?: string }>;
}) {
  const [params, doctors, settings] = await Promise.all([
    searchParams,
    getActiveDoctors(),
    getClinicSettings(),
  ]);

  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
      <h1 className="font-display text-4xl leading-[1.04] tracking-[-0.015em] text-ink sm:text-6xl">
        Book a visit
      </h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-muted">
        Choose a doctor, date, and open slot (IST) to receive your token number
        and a private cancellation link. No login is required.
      </p>

      <div className="mt-10">
        <BookingForm
          doctors={doctors}
          initialDoctorId={params.doctorId}
          turnstileSiteKey={turnstileSiteKey}
          dbConnected={settings.isFromDb}
        />
      </div>
    </div>
  );
}

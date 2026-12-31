import type { Metadata } from "next";
import { getClinicSettings } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How patient appointment contact details are collected, retained, protected, and deleted under the DPDP Act 2023 and 2025 Rules.",
};

export const dynamic = "force-dynamic";

export default async function PrivacyPage() {
  const settings = await getClinicSettings();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
      <h1 className="font-display text-4xl leading-[1.06] tracking-[-0.015em] text-ink sm:text-5xl">
        Privacy policy &amp; data notice
      </h1>
      <p className="mt-3 text-sm text-ink-muted">
        {settings.name} · Notice structured for India&apos;s Digital Personal
        Data Protection (DPDP) Act, 2023 and DPDP Rules, 2025.
      </p>

      <div className="mt-10 space-y-8 text-[15.5px] leading-relaxed text-ink-muted">
        <section>
          <h2 className="font-display text-2xl text-ink">
            1. What personal data we collect
          </h2>
          <p className="mt-2">
            When you book an outpatient appointment online, we collect only the
            minimum details needed to issue a token and manage the clinic queue:
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Patient name</li>
            <li>Mobile phone number</li>
            <li>Selected doctor, date, and time slot</li>
            <li>Date and time of your consent</li>
          </ul>
          <p className="mt-2 font-semibold text-ink">
            We do not ask for symptoms, medical history, diagnoses, Aadhaar,
            PAN, or document uploads through this website.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl text-ink">
            2. Why we use this data
          </h2>
          <p className="mt-2">
            Your details are used solely to schedule your requested appointment,
            assign a token number, allow you to cancel using your private cancel
            link, and help authorized clinic staff manage daily outpatient
            attendance. We do not sell patient contact data or use it for
            unsolicited marketing.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl text-ink">
            3. Consent &amp; retention period
          </h2>
          <p className="mt-2">
            Online bookings require explicit consent before submission, and the
            consent timestamp is stored alongside the appointment record.
          </p>
          <p className="mt-2">
            <strong>Retention period:</strong>{" "}
            {settings.privacyRetentionPeriod ||
              "[Retention Period — update in Admin → Settings]"}
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl text-ink">
            4. Cancellation, correction, and deletion requests
          </h2>
          <p className="mt-2">
            To cancel an upcoming appointment, use the private cancellation link
            shown on your booking confirmation screen.
          </p>
          <p className="mt-2">
            To withdraw consent, request correction, or ask for deletion of your
            contact record (subject to any retention required by applicable
            law), contact:
          </p>
          <div className="mt-4 rounded-[18px] bg-surface-sand p-5 text-sm text-ink">
            <p>
              <strong>Data Contact / Grievance Desk:</strong>{" "}
              {settings.grievanceContact ||
                "[Clinic Data Protection Contact Name & Email]"}
            </p>
            <p className="mt-1">
              <strong>Phone:</strong> {settings.phone}
            </p>
            {settings.email && (
              <p className="mt-1">
                <strong>Email:</strong> {settings.email}
              </p>
            )}
          </div>
        </section>

        <section>
          <h2 className="font-display text-2xl text-ink">
            5. Security safeguards
          </h2>
          <p className="mt-2">
            Access to the appointment register is restricted to authenticated
            clinic staff with role-based permissions. Passwords are stored as
            cryptographic hashes, cancellation keys are hashed in the database,
            connections use HTTPS in production, and administrative changes are
            recorded in an audit log.
          </p>
        </section>

        <section className="rounded-[18px] border border-emergency-border bg-emergency-bg p-5 text-xs leading-relaxed text-emergency-ink">
          <strong>Important notice:</strong> This privacy notice is a starting
          template and does not constitute legal advice. Confirm final wording,
          retention timelines, and regulatory requirements with your district
          CMO office or a qualified legal advisor before launch.
        </section>
      </div>
    </div>
  );
}

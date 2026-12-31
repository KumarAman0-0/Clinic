"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, XCircle } from "lucide-react";

interface CancelAppointmentClientProps {
  appointmentId: string;
  cancelKey: string;
}

interface CancelledDetails {
  tokenNo: number;
  doctorName: string;
  slotDateLabel: string;
  slotTimeLabel: string;
  alreadyCancelled: boolean;
}

export function CancelAppointmentClient({
  appointmentId,
  cancelKey,
}: CancelAppointmentClientProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CancelledDetails | null>(null);

  if (!appointmentId || !cancelKey) {
    return (
      <div className="rounded-[20px] border border-danger-border bg-surface p-7">
        <div className="flex items-center gap-2 text-danger-ink">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
          <h2 className="font-display text-2xl">Incomplete cancellation link</h2>
        </div>
        <p className="mt-2 text-sm text-ink-muted">
          This link is missing the appointment ID or cancellation key. Open the
          full link from your booking confirmation or contact the clinic desk.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex min-h-[46px] items-center rounded-full px-6 text-sm font-semibold text-ink ring-[1.5px] ring-inset ring-ink/40 hover:bg-surface-soft"
        >
          Back to home
        </Link>
      </div>
    );
  }

  async function handleCancel() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/appointments/${encodeURIComponent(appointmentId)}/cancel`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cancelKey }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Unable to cancel appointment.");
        return;
      }
      setResult(data.appointment as CancelledDetails);
    } catch {
      setError("Network error while cancelling. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <div className="rounded-[20px] border border-success-border bg-surface p-7">
        <div className="flex items-center gap-2 text-success-ink">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          <h2 className="font-display text-2xl">
            {result.alreadyCancelled
              ? "Appointment already cancelled"
              : "Appointment cancelled"}
          </h2>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          Token <strong className="text-ink">#{result.tokenNo}</strong> with{" "}
          <strong className="text-ink">{result.doctorName}</strong> on{" "}
          <strong className="text-ink">
            {result.slotDateLabel}, {result.slotTimeLabel} IST
          </strong>{" "}
          has been cancelled. That time slot is now open again.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/appointment"
            className="inline-flex min-h-[48px] items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-ink hover:bg-primary-hover"
          >
            Book a new slot
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[48px] items-center rounded-full px-6 text-sm font-semibold text-ink ring-[1.5px] ring-inset ring-ink/40 hover:bg-surface-soft"
          >
            Back to home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[20px] border border-border-subtle bg-surface p-7">
      <div className="flex items-center gap-2 text-ink">
        <XCircle className="h-5 w-5 text-danger-ink" aria-hidden="true" />
        <h2 className="font-display text-2xl">Confirm cancellation</h2>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
        Click below to cancel this appointment token and release the slot.
        Cancellation uses a POST request so automated link previews cannot
        cancel your visit by mistake.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-[14px] border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger-ink"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <button
          type="button"
          onClick={handleCancel}
          disabled={submitting}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#92241c] px-6 text-sm font-semibold text-white hover:bg-[#741b15] disabled:opacity-60 sm:w-auto"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Cancel my appointment
        </button>
        <Link
          href="/"
          className="inline-flex min-h-[48px] w-full items-center justify-center rounded-full px-6 text-sm font-semibold text-ink ring-[1.5px] ring-inset ring-ink/40 hover:bg-surface-soft sm:w-auto"
        >
          Keep appointment
        </Link>
      </div>
    </div>
  );
}

"use client";

import Image from "next/image";
import Script from "next/script";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Copy,
  AlertCircle,
  Loader2,
  Check,
  ShieldCheck,
} from "lucide-react";
import type { PublicDoctor } from "@/lib/queries";
import { formatFee } from "@/lib/content";
import {
  formatIstDate,
  generateAvailableSlots,
  getIstDateString,
  getNextIstDateStrings,
} from "@/lib/slots";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        }
      ) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

interface SlotItem {
  startUtc: string;
  timeHHMM: string;
  labelIst: string;
}

interface ConfirmedBooking {
  id: string;
  tokenNo: number;
  tokenDate: string;
  doctorName: string;
  slotDateLabel: string;
  slotTimeLabel: string;
  cancelUrl: string | null;
  isDemoPreview?: boolean;
}

interface BookingFormProps {
  doctors: PublicDoctor[];
  initialDoctorId?: string;
  turnstileSiteKey?: string;
  dbConnected: boolean;
}

function formatShortDateLabel(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(dt);
}

export function BookingForm({
  doctors,
  initialDoctorId,
  turnstileSiteKey,
  dbConnected,
}: BookingFormProps) {
  const todayStr = getIstDateString(new Date());
  const quickDates = getNextIstDateStrings(5);
  const maxDate = getNextIstDateStrings(31)[30];

  const defaultDoctor =
    doctors.find((d) => d.id === initialDoctorId)?.id || doctors[0]?.id || "";

  const [doctorId, setDoctorId] = useState(defaultDoctor);
  const [dateStr, setDateStr] = useState(todayStr);
  const [slots, setSlots] = useState<SlotItem[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [onLeave, setOnLeave] = useState(false);
  const [leaveReason, setLeaveReason] = useState<string | null>(null);

  const [selectedSlot, setSelectedSlot] = useState<SlotItem | null>(null);
  const [patientName, setPatientName] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);

  const [turnstileToken, setTurnstileToken] = useState<string>("");
  const [turnstileReady, setTurnstileReady] = useState(false);
  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmed, setConfirmed] = useState<ConfirmedBooking | null>(null);
  const [copied, setCopied] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const selectedDoctor = doctors.find((d) => d.id === doctorId) ?? null;

  useEffect(() => {
    if (!doctorId || !dateStr) {
      setSlots([]);
      return;
    }

    if (!dbConnected) {
      setSlotsError(null);
      setOnLeave(false);
      setLeaveReason(null);
      setSelectedSlot(null);
      const doc = doctors.find((d) => d.id === doctorId);
      if (!doc) {
        setSlots([]);
        return;
      }
      setSlots(
        generateAvailableSlots({
          dateStr,
          schedules: doc.schedules,
          isOnLeave: false,
          bookedSlotStartsUtc: [],
          now: new Date(),
        })
      );
      return;
    }

    let cancelled = false;
    setSlotsLoading(true);
    setSlotsError(null);
    setSelectedSlot(null);

    fetch(
      `/api/slots?doctorId=${encodeURIComponent(
        doctorId
      )}&date=${encodeURIComponent(dateStr)}`
    )
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || "Unable to load available slots.");
        }
        return data as {
          onLeave: boolean;
          leaveReason?: string | null;
          slots: SlotItem[];
        };
      })
      .then((data) => {
        if (cancelled) return;
        setOnLeave(Boolean(data.onLeave));
        setLeaveReason(data.leaveReason || null);
        setSlots(data.slots || []);
      })
      .catch((err) => {
        if (cancelled) return;
        setSlots([]);
        setOnLeave(false);
        setLeaveReason(null);
        setSlotsError(
          err instanceof Error ? err.message : "Unable to load slots."
        );
      })
      .finally(() => {
        if (!cancelled) setSlotsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [doctorId, dateStr, reloadTick, dbConnected, doctors]);

  useEffect(() => {
    if (
      !turnstileSiteKey ||
      !turnstileReady ||
      !turnstileContainerRef.current ||
      !window.turnstile ||
      confirmed
    ) {
      return;
    }

    if (turnstileWidgetIdRef.current) {
      window.turnstile.remove(turnstileWidgetIdRef.current);
      turnstileWidgetIdRef.current = null;
    }

    turnstileWidgetIdRef.current = window.turnstile.render(
      turnstileContainerRef.current,
      {
        sitekey: turnstileSiteKey,
        callback: (token) => setTurnstileToken(token),
        "expired-callback": () => setTurnstileToken(""),
        "error-callback": () => setTurnstileToken(""),
      }
    );

    return () => {
      if (turnstileWidgetIdRef.current && window.turnstile) {
        window.turnstile.remove(turnstileWidgetIdRef.current);
        turnstileWidgetIdRef.current = null;
      }
    };
  }, [turnstileSiteKey, turnstileReady, confirmed]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    setFieldErrors({});

    if (!selectedSlot) {
      setSubmitError("Please select an available time slot.");
      return;
    }
    if (!consent) {
      setFieldErrors({
        consent:
          "Please confirm consent to store your contact details for this booking.",
      });
      return;
    }
    if (!dbConnected) {
      const nextErrors: Record<string, string> = {};
      if (patientName.trim().length < 2) {
        nextErrors.patientName = "Please enter the patient's full name.";
      }
      const digits = phone.replace(/\D/g, "");
      if (digits.length < 10) {
        nextErrors.phone = "Enter a 10-digit mobile number.";
      }
      if (Object.keys(nextErrors).length > 0) {
        setFieldErrors(nextErrors);
        return;
      }
      setConfirmed({
        id: "demo-preview",
        tokenNo: 7,
        tokenDate: dateStr,
        doctorName: selectedDoctor?.name || "Doctor (Demo)",
        slotDateLabel: formatIstDate(new Date(selectedSlot.startUtc)),
        slotTimeLabel: selectedSlot.labelIst,
        cancelUrl: null,
        isDemoPreview: true,
      });
      return;
    }

    if (turnstileSiteKey && !turnstileToken) {
      setSubmitError("Please complete the human verification check.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctorId,
          patientName,
          phone,
          slotStart: selectedSlot.startUtc,
          consent: true,
          turnstileToken: turnstileToken || undefined,
        }),
      });

      const data = await res.json();

      if (res.status === 409) {
        setSubmitError(
          data?.error ||
            "This slot was just booked by another patient. Please select a different slot."
        );
        setSelectedSlot(null);
        setReloadTick((n) => n + 1);
        if (turnstileWidgetIdRef.current && window.turnstile) {
          window.turnstile.reset(turnstileWidgetIdRef.current);
          setTurnstileToken("");
        }
        return;
      }

      if (!res.ok) {
        setSubmitError(data?.error || "Booking failed. Please check your details.");
        if (data?.fields) setFieldErrors(data.fields);
        if (turnstileWidgetIdRef.current && window.turnstile) {
          window.turnstile.reset(turnstileWidgetIdRef.current);
          setTurnstileToken("");
        }
        return;
      }

      setConfirmed(data.appointment as ConfirmedBooking);
    } catch {
      setSubmitError(
        "Network error while submitting your booking. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyCancelUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  }

  if (confirmed) {
    return (
      <div className="mx-auto max-w-2xl rounded-[22px] border border-success-border bg-surface p-7 sm:p-10">
        <div className="flex items-center gap-2.5 text-success-ink">
          <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
          <h2 className="font-display text-2xl sm:text-3xl">
            {confirmed.isDemoPreview
              ? "Demo booking preview"
              : "Appointment confirmed"}
          </h2>
        </div>

        {confirmed.isDemoPreview && (
          <p className="mt-4 rounded-2xl border border-emergency-border bg-emergency-bg px-4 py-3 text-xs leading-relaxed text-emergency-ink">
            Demo mode: no database is connected, so this token was{" "}
            <strong>not saved or sent</strong>. Connect PostgreSQL to enable
            live slot locking, unique tokens, and private cancellation links.
          </p>
        )}

        <div className="mt-6 rounded-[20px] bg-primary p-8 text-center text-white">
          <p className="text-xs font-semibold uppercase tracking-widest text-white/75">
            Your Token Number
          </p>
          <p className="font-display tabular-nums mt-2 text-6xl leading-none">
            #{confirmed.tokenNo}
          </p>
          <p className="mt-4 text-base font-medium">{confirmed.doctorName}</p>
          <p className="mt-1 text-sm text-white/85">
            {confirmed.slotDateLabel} · {confirmed.slotTimeLabel} IST
          </p>
        </div>

        <p className="mt-6 text-sm leading-relaxed text-ink-muted">
          Please note down or screenshot your token number and show it at the
          clinic reception desk when you arrive.
        </p>

        {confirmed.cancelUrl && (
          <div className="mt-5 rounded-[16px] bg-surface-sand/65 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink">
              Private Cancellation Link (Save This)
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Keep this link private. Anyone with it can cancel your booking.
            </p>
            <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center">
              <code className="block min-w-0 flex-1 break-all rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs text-ink">
                {confirmed.cancelUrl}
              </code>
              <button
                type="button"
                onClick={() => handleCopyCancelUrl(confirmed.cancelUrl!)}
                className="print-hide inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-canvas hover:bg-primary sm:w-auto"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy link
                  </>
                )}
              </button>
            </div>
            <div className="mt-3">
              <a
                href={confirmed.cancelUrl}
                className="text-xs font-semibold text-primary underline underline-offset-4"
              >
                Open cancellation page
              </a>
            </div>
          </div>
        )}

        <div className="print-hide mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[48px] w-full rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-canvas hover:bg-primary sm:w-auto"
          >
            Print / Save token
          </button>
          <button
            type="button"
            onClick={() => {
              setConfirmed(null);
              setPatientName("");
              setPhone("");
              setConsent(false);
              setSelectedSlot(null);
              setReloadTick((n) => n + 1);
            }}
            className="min-h-[48px] w-full rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-ink hover:bg-primary-hover sm:w-auto"
          >
            Book another visit
          </button>
          <Link
            href="/"
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-full px-6 py-2.5 text-sm font-semibold text-ink ring-[1.5px] ring-inset ring-ink/40 hover:bg-surface-soft sm:w-auto"
          >
            Back to home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      {turnstileSiteKey && (
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
          strategy="afterInteractive"
          onLoad={() => setTurnstileReady(true)}
        />
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_38%] lg:gap-12">
        <div>
          {!dbConnected && (
            <div className="mb-7 rounded-[16px] border border-emergency-border bg-emergency-bg p-4 text-sm text-emergency-ink">
              Demo preview mode: showing sample slots from the demo timetable.
              Connect PostgreSQL (<code>DATABASE_URL</code>) to save real
              bookings and enforce double-booking prevention.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8" noValidate>
            {/* Pill selector 1: Which doctor? */}
            <fieldset>
              <legend className="font-display text-2xl text-ink">
                Which doctor?
              </legend>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {doctors.map((d) => {
                  const active = doctorId === d.id;
                  return (
                    <label key={d.id} className="relative cursor-pointer">
                      <input
                        type="radio"
                        name="doctorChoice"
                        value={d.id}
                        checked={active}
                        onChange={() => setDoctorId(d.id)}
                        className="peer sr-only"
                      />
                      <span
                        className={`inline-flex min-h-[48px] items-center rounded-full px-5 py-2.5 text-sm font-medium transition-colors peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus ${
                          active
                            ? "bg-ink text-canvas"
                            : "text-ink ring-[1.5px] ring-inset ring-ink/35 hover:bg-surface-soft"
                        }`}
                      >
                        {d.name}
                      </span>
                    </label>
                  );
                })}
              </div>
              {selectedDoctor && (
                <p className="mt-2.5 text-xs text-ink-muted">
                  {selectedDoctor.qualification} · {selectedDoctor.speciality} ·
                  Fee:{" "}
                  <span className="tabular-nums font-semibold text-ink">
                    {formatFee(selectedDoctor.fee)}
                  </span>
                </p>
              )}
            </fieldset>

            {/* Pill selector 2: When? */}
            <fieldset>
              <legend className="font-display text-2xl text-ink">When?</legend>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {quickDates.map((d, idx) => {
                  const active = dateStr === d;
                  return (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setDateStr(d)}
                      className={`min-h-[48px] rounded-full px-5 py-2 text-sm font-medium transition-colors ${
                        active
                          ? "bg-ink text-canvas"
                          : "text-ink ring-[1.5px] ring-inset ring-ink/35 hover:bg-surface-soft"
                      }`}
                    >
                      {idx === 0
                        ? "Today"
                        : idx === 1
                        ? "Tomorrow"
                        : formatShortDateLabel(d)}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3">
                <label
                  htmlFor="appointmentDate"
                  className="mr-3 text-xs font-medium text-ink-muted"
                >
                  Or pick another date (IST):
                </label>
                <input
                  id="appointmentDate"
                  type="date"
                  min={todayStr}
                  max={maxDate}
                  value={dateStr}
                  onChange={(e) => setDateStr(e.target.value)}
                  className="mt-1.5 block min-h-[48px] w-full rounded-xl border border-ink/35 bg-surface px-3.5 py-2 text-sm text-ink sm:mt-0 sm:inline-block sm:w-auto"
                />
              </div>
            </fieldset>

            {/* Pill selector 3: Time slot */}
            <fieldset>
              <div className="flex items-center justify-between gap-2">
                <legend className="font-display text-2xl text-ink">
                  Available slots (IST)
                </legend>
                {dbConnected && (
                  <button
                    type="button"
                    onClick={() => setReloadTick((n) => n + 1)}
                    className="text-xs font-semibold text-primary underline underline-offset-4"
                  >
                    Refresh slots
                  </button>
                )}
              </div>

              <div className="mt-3">
                {slotsLoading ? (
                  <div className="flex items-center gap-2 py-3 text-sm text-ink-muted">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Checking available slots…
                  </div>
                ) : slotsError ? (
                  <p className="rounded-[14px] border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger-ink">
                    {slotsError}
                  </p>
                ) : onLeave ? (
                  <div className="rounded-[14px] border border-emergency-border bg-emergency-bg px-4 py-3 text-sm text-emergency-ink">
                    The doctor is on leave on this date
                    {leaveReason ? ` (${leaveReason})` : ""}. Please pick
                    another day.
                  </div>
                ) : slots.length === 0 ? (
                  <p className="rounded-[14px] bg-surface-sand/55 px-4 py-3 text-sm text-ink-muted">
                    No open slots remain for this date. Please choose another
                    day.
                  </p>
                ) : (
                  <div
                    role="radiogroup"
                    aria-label="Available appointment slots"
                    className="flex flex-wrap gap-2.5"
                  >
                    {slots.map((slot) => {
                      const selected = selectedSlot?.startUtc === slot.startUtc;
                      return (
                        <button
                          key={slot.startUtc}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => {
                            setSelectedSlot(slot);
                            setSubmitError(null);
                          }}
                          className={`tabular-nums min-h-[48px] rounded-full px-5 py-2 text-sm font-medium transition-colors ${
                            selected
                              ? "bg-primary text-white"
                              : "bg-surface text-ink ring-[1.5px] ring-inset ring-ink/30 hover:bg-surface-soft"
                          }`}
                        >
                          {slot.labelIst}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </fieldset>

            {/* Minimal Patient Details + DPDP Consent */}
            <div className="space-y-4 border-t border-border-subtle pt-6">
              <div className="flex items-center gap-2 text-ink">
                <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                <h2 className="font-display text-2xl">Your contact details</h2>
              </div>
              <p className="text-xs text-ink-muted">
                We ask only for your name and phone number to issue a token.{" "}
                <strong className="text-ink">
                  Do not enter symptoms, medical history, or ID documents.
                </strong>
              </p>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="patientName"
                    className="block text-sm font-medium text-ink"
                  >
                    Patient full name
                  </label>
                  <input
                    id="patientName"
                    name="patientName"
                    type="text"
                    autoComplete="name"
                    required
                    maxLength={80}
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="Enter full name"
                    className="mt-1.5 block h-[52px] w-full rounded-[14px] border-[1.5px] border-ink/40 bg-surface px-4 text-sm text-ink"
                  />
                  {fieldErrors.patientName && (
                    <p className="mt-1 text-xs text-danger-ink">
                      {fieldErrors.patientName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="phone"
                    className="block text-sm font-medium text-ink"
                  >
                    Mobile number (India)
                  </label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    required
                    maxLength={16}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="mt-1.5 block h-[52px] w-full rounded-[14px] border-[1.5px] border-ink/40 bg-surface px-4 text-sm text-ink"
                  />
                  {fieldErrors.phone && (
                    <p className="mt-1 text-xs text-danger-ink">
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-[16px] bg-surface-sand/55 p-4 text-sm">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-primary"
                />
                <span className="text-xs leading-relaxed text-ink-muted">
                  I consent to the clinic storing my name and mobile number
                  solely to schedule this appointment and issue a token, as
                  explained in the{" "}
                  <Link
                    href="/privacy"
                    target="_blank"
                    className="font-semibold text-primary underline underline-offset-2"
                  >
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
              {fieldErrors.consent && (
                <p className="text-xs text-danger-ink">{fieldErrors.consent}</p>
              )}

              {turnstileSiteKey && (
                <div className="max-w-full overflow-x-auto pt-1">
                  <div ref={turnstileContainerRef} />
                </div>
              )}

              {submitError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-[14px] border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger-ink"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-primary px-8 py-3 text-[15.5px] font-semibold text-primary-ink transition-all hover:bg-primary-hover active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55 sm:w-auto sm:min-w-[210px]"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Booking…
                    </>
                  ) : dbConnected ? (
                    "Confirm visit token"
                  ) : (
                    "Preview demo token"
                  )}
                </button>
                {selectedSlot && (
                  <p className="text-xs text-ink-muted">
                    Selected:{" "}
                    <strong className="text-ink">
                      {formatShortDateLabel(dateStr)}, {selectedSlot.labelIst} IST
                    </strong>
                  </p>
                )}
              </div>
            </div>
          </form>
        </div>

        {/* Calm editorial side image */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 overflow-hidden rounded-[22px] bg-surface-sand">
            <div className="relative aspect-[4/5] w-full">
              <Image
                src="/images/services-clinic.webp"
                alt="Minimalist clinic desk with cream linen notebook, dark green pen, glass of water, and neem leaves"
                fill
                sizes="38vw"
                className="object-cover"
              />
            </div>
            <div className="p-6 text-sm leading-relaxed text-ink-muted">
              <p className="font-display text-xl text-ink">
                Before you arrive
              </p>
              <p className="mt-2">
                Bring past prescriptions or recent reports if you have them.
                Online booking issues a token number immediately; payment is
                collected at the clinic desk.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}

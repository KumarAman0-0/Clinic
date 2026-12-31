import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, Clock } from "lucide-react";
import { getActiveDoctors } from "@/lib/queries";
import { formatFee } from "@/lib/content";
import { summarizeWeeklySchedule } from "@/lib/slots";
import { getDoctorPalette } from "@/lib/palette";

export const metadata: Metadata = {
  title: "Doctors",
  description:
    "View doctor qualifications, specialities, medical council registration numbers, consultation fees, and weekly OPD timings.",
};

export const dynamic = "force-dynamic";

export default async function DoctorsPage() {
  const doctors = await getActiveDoctors();

  return (
    <div>
      <section className="mx-auto max-w-[1360px] px-4 pb-10 pt-12 sm:px-6 lg:px-10 lg:pb-14 lg:pt-16">
        <h1 className="font-display text-balance text-4xl leading-[1.04] tracking-[-0.015em] text-ink sm:text-6xl">
          Consulting doctors
        </h1>
        <p className="text-pretty mt-4 max-w-2xl text-base leading-relaxed text-ink-muted sm:text-lg">
          Qualifications, medical council registration numbers, consultation
          fees, and weekly outpatient timings (shown in IST).
        </p>
      </section>

      {doctors.length === 0 ? (
        <section className="mx-auto max-w-[1360px] px-4 pb-16 sm:px-6 lg:px-10">
          <div className="rounded-[20px] border border-border-subtle bg-surface p-8 text-sm text-ink-muted">
            No active doctor profiles have been configured yet. Update doctor
            details in Admin → Settings.
          </div>
        </section>
      ) : (
        <section
          aria-label="Doctor profiles"
          className={`grid grid-cols-1 ${
            doctors.length === 2
              ? "sm:grid-cols-2"
              : doctors.length >= 3
              ? "sm:grid-cols-2 lg:grid-cols-3"
              : "md:grid-cols-12"
          }`}
        >
          {doctors.map((doctor, idx) => {
            const palette = getDoctorPalette(idx);
            const weekly = summarizeWeeklySchedule(doctor.schedules);
            const hasSchedule = weekly.some((d) => d.hours !== "Closed");
            const isSingle = doctors.length === 1;

            if (isSingle) {
              return (
                <div
                  key={doctor.id}
                  className="mx-auto grid w-full max-w-[1360px] grid-cols-1 gap-0 px-4 pb-16 sm:px-6 md:col-span-12 md:grid-cols-12 lg:px-10"
                >
                  <article
                    className={`flex flex-col justify-between gap-8 rounded-t-[22px] p-8 sm:p-12 md:col-span-7 md:rounded-l-[22px] md:rounded-tr-none ${palette.bg} ${palette.text}`}
                  >
                    <div>
                      <h2 className="font-display text-4xl leading-tight sm:text-5xl">
                        {doctor.name}
                      </h2>
                      <p className="mt-2 text-lg font-medium opacity-95">
                        {doctor.qualification}
                      </p>
                      <p className="mt-1 text-sm opacity-85">
                        Speciality: {doctor.speciality}
                      </p>

                      <div className="mt-6 inline-flex max-w-full flex-wrap items-center gap-2 rounded-2xl bg-black/15 px-4 py-2 text-xs font-medium break-words">
                        <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="min-w-0 break-words">
                          {doctor.council} · Reg. No.: {doctor.regNumber}
                        </span>
                      </div>

                      {doctor.bio && (
                        <p className="mt-6 max-w-xl text-base leading-relaxed opacity-90">
                          {doctor.bio}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      <Link
                        href={`/appointment?doctorId=${encodeURIComponent(doctor.id)}`}
                        className={`inline-flex min-h-[50px] items-center justify-center rounded-full px-7 py-3 text-[15px] font-semibold transition-all active:scale-[0.98] ${palette.buttonBg}`}
                      >
                        Book with {doctor.name}
                      </Link>
                      <span className="tabular-nums text-sm font-semibold opacity-95">
                        Fee: {formatFee(doctor.fee)}
                      </span>
                    </div>
                  </article>

                  <aside className="rounded-b-[22px] bg-surface-sand p-8 sm:p-10 md:col-span-5 md:rounded-r-[22px] md:rounded-bl-none">
                    <div className="flex items-center gap-2 text-ink">
                      <Clock className="h-5 w-5 text-primary" aria-hidden="true" />
                      <h3 className="font-display text-2xl">
                        Weekly timings (IST)
                      </h3>
                    </div>
                    {hasSchedule ? (
                      <dl className="mt-5 divide-y divide-ink/15 text-sm">
                        {weekly.map((day) => (
                          <div
                            key={day.weekday}
                            className="flex items-center justify-between gap-4 py-2.5"
                          >
                            <dt className="font-semibold text-ink">
                              {day.dayName}
                            </dt>
                            <dd className="tabular-nums text-right text-ink-muted">
                              {day.hours}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    ) : (
                      <p className="mt-4 text-sm text-ink-muted">
                        Weekly schedule will appear once configured in Admin →
                        Schedule.
                      </p>
                    )}
                  </aside>
                </div>
              );
            }

            return (
              <article
                key={doctor.id}
                className={`flex min-h-[420px] flex-col justify-between gap-8 p-8 sm:p-10 lg:p-12 ${palette.bg} ${palette.text}`}
              >
                <div>
                  <h2 className="font-display text-3xl leading-[1.06] sm:text-4xl lg:text-5xl">
                    {doctor.name}
                  </h2>
                  <p className="mt-3 text-base font-medium opacity-95">
                    {doctor.qualification}
                  </p>
                  <p className="mt-1 text-sm opacity-85">{doctor.speciality}</p>

                  <p className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-black/15 px-3.5 py-1.5 text-xs font-medium">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {doctor.council} · {doctor.regNumber}
                  </p>

                  {doctor.bio && (
                    <p className="mt-5 text-[15px] leading-relaxed opacity-90">
                      {doctor.bio}
                    </p>
                  )}

                  {hasSchedule && (
                    <dl className="mt-5 space-y-1 border-t border-current/20 pt-4 text-xs opacity-90">
                      {weekly
                        .filter((d) => d.hours !== "Closed")
                        .map((d) => (
                          <div
                            key={d.weekday}
                            className="flex justify-between gap-3"
                          >
                            <dt className="font-semibold">{d.dayName.slice(0, 3)}</dt>
                            <dd className="tabular-nums text-right">{d.hours}</dd>
                          </div>
                        ))}
                    </dl>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <Link
                    href={`/appointment?doctorId=${encodeURIComponent(doctor.id)}`}
                    className={`inline-flex min-h-[48px] items-center justify-center rounded-full px-6 py-2.5 text-sm font-semibold transition-all active:scale-[0.98] ${palette.buttonBg}`}
                  >
                    Book with {doctor.name}
                  </Link>
                  <span className="tabular-nums text-sm font-semibold opacity-95">
                    {formatFee(doctor.fee)}
                  </span>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}

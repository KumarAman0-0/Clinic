"use client";

import { useState } from "react";
import type { PublicDoctor } from "@/lib/queries";
import { getDoctorPalette } from "@/lib/palette";
import { formatTime12Hour, timeToMinutes } from "@/lib/slots";

const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

interface ShiftCard {
  doctorId: string;
  doctorName: string;
  startTime: string;
  endTime: string;
  paletteIndex: number;
}

function compactTime(hhmm: string): string {
  return formatTime12Hour(hhmm)
    .replace(":00 ", " ")
    .replace(/^0/, "");
}

export function WeeklyTimetable({ doctors }: { doctors: PublicDoctor[] }) {
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>("all");

  const hasAnySchedules = doctors.some((d) => d.schedules.length > 0);
  const includesSunday = doctors.some((d) =>
    d.schedules.some((s) => s.weekday === 0)
  );
  const displayWeekdays = includesSunday
    ? [1, 2, 3, 4, 5, 6, 0]
    : [1, 2, 3, 4, 5, 6];

  const shiftsByDay = new Map<number, ShiftCard[]>();
  for (const wd of displayWeekdays) {
    shiftsByDay.set(wd, []);
  }

  doctors.forEach((doc, idx) => {
    doc.schedules.forEach((s) => {
      const list = shiftsByDay.get(s.weekday);
      if (list) {
        list.push({
          doctorId: doc.id,
          doctorName: doc.name,
          startTime: s.startTime,
          endTime: s.endTime,
          paletteIndex: idx,
        });
      }
    });
  });

  for (const wd of displayWeekdays) {
    const list = shiftsByDay.get(wd);
    if (list) {
      list.sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
    }
  }

  return (
    <section
      aria-labelledby="timetable-heading"
      className="mx-auto max-w-[1360px] px-4 py-14 sm:px-6 lg:px-10 lg:py-20"
    >
      <h2
        id="timetable-heading"
        className="font-display text-balance text-3xl leading-[1.08] tracking-[-0.015em] text-ink sm:text-5xl"
      >
        Who is in this week
      </h2>

      {doctors.length > 1 && (
        <div
          className="mt-6 flex flex-wrap gap-2.5"
          role="group"
          aria-label="Filter timetable by doctor"
        >
          <button
            type="button"
            aria-pressed={selectedDoctorId === "all"}
            onClick={() => setSelectedDoctorId("all")}
            className={`min-h-[44px] rounded-full px-5 py-2 text-sm font-medium transition-colors ${
              selectedDoctorId === "all"
                ? "bg-ink text-canvas"
                : "text-ink ring-1 ring-inset ring-ink/30 hover:bg-surface-soft"
            }`}
          >
            Everyone
          </button>
          {doctors.map((doc, idx) => {
            const active = selectedDoctorId === doc.id;
            const palette = getDoctorPalette(idx);
            return (
              <button
                key={doc.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedDoctorId(doc.id)}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-ink text-canvas"
                    : "text-ink ring-1 ring-inset ring-ink/30 hover:bg-surface-soft"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2.5 w-2.5 rounded-full ${palette.pillDot} ${
                    active ? "ring-1 ring-canvas/70" : ""
                  }`}
                />
                {doc.name}
              </button>
            );
          })}
        </div>
      )}

      {!hasAnySchedules ? (
        <div className="mt-8 grid grid-cols-1 gap-2.5 md:grid-cols-6">
          {displayWeekdays.map((wd) => (
            <div
              key={wd}
              className="grid grid-cols-[46px_1fr] items-center gap-2 md:block"
            >
              <p className="text-sm font-semibold text-ink">
                {SHORT_DAYS[wd]}
              </p>
              <div className="mt-0 rounded-[14px] border border-dashed border-border-subtle bg-surface-sand/45 p-4 text-xs leading-relaxed text-ink-muted md:mt-2 md:min-h-[112px]">
                Timings pending setup in Admin → Schedule
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div
          className={`mt-8 grid grid-cols-1 gap-2.5 ${
            includesSunday ? "md:grid-cols-7" : "md:grid-cols-6"
          }`}
        >
          {displayWeekdays.map((wd) => {
            const shifts = shiftsByDay.get(wd) || [];
            return (
              <div
                key={wd}
                className="grid grid-cols-[46px_1fr] items-start gap-2.5 md:flex md:flex-col md:gap-2"
              >
                <p className="pt-3 text-sm font-semibold text-ink md:pt-0">
                  {SHORT_DAYS[wd]}
                </p>

                {shifts.length === 0 ? (
                  <div className="flex min-h-[58px] items-center rounded-[14px] border border-dashed border-border-subtle px-3.5 text-xs text-ink-muted md:min-h-[108px] md:w-full md:items-start md:pt-4">
                    Closed
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2 min-[390px]:grid-cols-2 md:flex md:w-full md:flex-col md:gap-2">
                    {shifts.map((shift, sIdx) => {
                      const palette = getDoctorPalette(shift.paletteIndex);
                      const dimmed =
                        selectedDoctorId !== "all" &&
                        selectedDoctorId !== shift.doctorId;
                      return (
                        <div
                          key={`${wd}-${shift.doctorId}-${shift.startTime}-${sIdx}`}
                          className={`min-w-0 rounded-[14px] p-3 transition-opacity duration-300 md:min-h-[108px] md:p-4 ${
                            palette.bg
                          } ${palette.text} ${dimmed ? "opacity-15" : "opacity-100"}`}
                        >
                          <p className="font-display break-words text-base leading-tight md:text-[19px]">
                            {shift.doctorName}
                          </p>
                          <p className="tabular-nums mt-1.5 text-xs opacity-90 md:text-[13.5px]">
                            {compactTime(shift.startTime)} to{" "}
                            {compactTime(shift.endTime)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <p className="mt-5 text-[15px] text-ink-muted">
        Walk in during these hours, or book a token online to reduce waiting
        time. Timings are in IST (Asia/Kolkata).
      </p>
    </section>
  );
}

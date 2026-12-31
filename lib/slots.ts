export const CLINIC_TIMEZONE = "Asia/Kolkata";
const IST_OFFSET_MINUTES = 330; // UTC+05:30 (India does not observe DST)
const IST_OFFSET_MS = IST_OFFSET_MINUTES * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export interface ScheduleWindow {
  weekday: number; // 0 = Sunday .. 6 = Saturday
  startTime: string; // "HH:mm" in IST
  endTime: string; // "HH:mm" in IST
  slotMinutes: number;
}

export interface AvailableSlot {
  startUtc: string; // ISO-8601 UTC string
  timeHHMM: string; // "09:30" in IST
  labelIst: string; // "09:30 AM"
}

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isValidDateString(dateStr: string): boolean {
  const match = DATE_RE.exec(dateStr);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const probe = new Date(Date.UTC(year, month - 1, day));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  );
}

export function isValidTimeString(timeStr: string): boolean {
  return TIME_RE.test(timeStr);
}

export function timeToMinutes(timeStr: string): number {
  const match = TIME_RE.exec(timeStr);
  if (!match) {
    throw new Error(`Invalid HH:mm time string: ${timeStr}`);
  }
  return Number(match[1]) * 60 + Number(match[2]);
}

export function minutesToTimeHHMM(totalMinutes: number): string {
  const clamped = ((totalMinutes % 1440) + 1440) % 1440;
  const hours = Math.floor(clamped / 60);
  const mins = clamped % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export function formatTime12Hour(timeHHMM: string): string {
  const [hStr, mStr] = timeHHMM.split(":");
  const h = Number(hStr);
  const period = h >= 12 ? "PM" : "AM";
  const displayH = h % 12 === 0 ? 12 : h % 12;
  return `${String(displayH).padStart(2, "0")}:${mStr} ${period}`;
}

/**
 * Returns YYYY-MM-DD for a UTC Date interpreted in Asia/Kolkata.
 */
export function getIstDateString(date: Date): string {
  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Returns HH:mm for a UTC Date interpreted in Asia/Kolkata.
 */
export function getIstTimeHHMM(date: Date): string {
  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  const h = String(shifted.getUTCHours()).padStart(2, "0");
  const m = String(shifted.getUTCMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

/**
 * Returns 0 (Sunday) .. 6 (Saturday) for a YYYY-MM-DD date in IST.
 */
export function getIstWeekday(dateStr: string): number {
  if (!isValidDateString(dateStr)) {
    throw new Error(`Invalid date string: ${dateStr}`);
  }
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/**
 * Converts an IST wall-clock date + time into a UTC Date instance.
 */
export function istDateTimeToUtc(dateStr: string, timeHHMM: string): Date {
  if (!isValidDateString(dateStr)) {
    throw new Error(`Invalid date string: ${dateStr}`);
  }
  if (!isValidTimeString(timeHHMM)) {
    throw new Error(`Invalid time string: ${timeHHMM}`);
  }
  const [y, m, d] = dateStr.split("-").map(Number);
  const totalMins = timeToMinutes(timeHHMM);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  const utcMs = Date.UTC(y, m - 1, d, hours, mins, 0, 0) - IST_OFFSET_MS;
  return new Date(utcMs);
}

/**
 * Returns the half-open UTC interval [startUtc, endUtc) covering a full IST calendar day.
 */
export function getIstDayBoundsUtc(dateStr: string): {
  startUtc: Date;
  endUtc: Date;
} {
  const startUtc = istDateTimeToUtc(dateStr, "00:00");
  return { startUtc, endUtc: new Date(startUtc.getTime() + DAY_MS) };
}

/**
 * Converts a YYYY-MM-DD date string to a UTC midnight Date suitable for Prisma `@db.Date`.
 */
export function dateStringToDbDate(dateStr: string): Date {
  if (!isValidDateString(dateStr)) {
    throw new Error(`Invalid date string: ${dateStr}`);
  }
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function dbDateToDateString(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatIstTime(date: Date): string {
  return formatTime12Hour(getIstTimeHHMM(date));
}

export function formatIstDate(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: CLINIC_TIMEZONE,
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatIstDateTime(date: Date): string {
  return `${formatIstDate(date)}, ${formatIstTime(date)} IST`;
}

export function getNextIstDateStrings(
  days: number,
  now: Date = new Date()
): string[] {
  const todayStr = getIstDateString(now);
  const startUtc = dateStringToDbDate(todayStr).getTime();
  const result: string[] = [];
  for (let i = 0; i < days; i++) {
    result.push(dbDateToDateString(new Date(startUtc + i * DAY_MS)));
  }
  return result;
}

export interface GenerateSlotsInput {
  dateStr: string;
  schedules: ScheduleWindow[];
  isOnLeave: boolean;
  bookedSlotStartsUtc: Iterable<Date | string>;
  now?: Date;
  minLeadMinutes?: number;
  maxAdvanceDays?: number;
}

/**
 * Generates candidate slot starts for an IST date based on weekly schedule windows,
 * ignoring past slots, leave days, and active (non-cancelled) bookings.
 */
export function generateAvailableSlots({
  dateStr,
  schedules,
  isOnLeave,
  bookedSlotStartsUtc,
  now = new Date(),
  minLeadMinutes = 15,
  maxAdvanceDays = 30,
}: GenerateSlotsInput): AvailableSlot[] {
  if (!isValidDateString(dateStr) || isOnLeave) {
    return [];
  }

  const todayStr = getIstDateString(now);
  if (dateStr < todayStr) {
    return [];
  }

  const diffDays = Math.round(
    (dateStringToDbDate(dateStr).getTime() -
      dateStringToDbDate(todayStr).getTime()) /
      DAY_MS
  );
  if (diffDays > maxAdvanceDays) {
    return [];
  }

  const weekday = getIstWeekday(dateStr);
  const dayWindows = schedules.filter((w) => w.weekday === weekday);
  if (dayWindows.length === 0) {
    return [];
  }

  const bookedSet = new Set<number>();
  for (const item of bookedSlotStartsUtc) {
    const dt = item instanceof Date ? item : new Date(item);
    bookedSet.add(dt.getTime());
  }

  const cutoffMs = now.getTime() + minLeadMinutes * 60 * 1000;
  const seenMs = new Set<number>();
  const slots: AvailableSlot[] = [];

  for (const window of dayWindows) {
    if (
      !isValidTimeString(window.startTime) ||
      !isValidTimeString(window.endTime) ||
      !Number.isInteger(window.slotMinutes) ||
      window.slotMinutes <= 0
    ) {
      continue;
    }

    const startMin = timeToMinutes(window.startTime);
    const endMin = timeToMinutes(window.endTime);
    if (endMin <= startMin) continue;

    for (
      let cursor = startMin;
      cursor + window.slotMinutes <= endMin;
      cursor += window.slotMinutes
    ) {
      const timeHHMM = minutesToTimeHHMM(cursor);
      const slotDate = istDateTimeToUtc(dateStr, timeHHMM);
      const ms = slotDate.getTime();

      if (ms <= cutoffMs) continue;
      if (bookedSet.has(ms)) continue;
      if (seenMs.has(ms)) continue;

      seenMs.add(ms);
      slots.push({
        startUtc: slotDate.toISOString(),
        timeHHMM,
        labelIst: formatTime12Hour(timeHHMM),
      });
    }
  }

  slots.sort(
    (a, b) => new Date(a.startUtc).getTime() - new Date(b.startUtc).getTime()
  );
  return slots;
}

/**
 * Verifies that a given UTC slotStart lands exactly on an allowed schedule
 * boundary in IST for that weekday and is not on a leave date.
 */
export function isSlotWithinSchedule(
  slotStartUtc: Date,
  schedules: ScheduleWindow[],
  isOnLeave: boolean
): boolean {
  if (isOnLeave || Number.isNaN(slotStartUtc.getTime())) {
    return false;
  }
  if (slotStartUtc.getUTCSeconds() !== 0 || slotStartUtc.getUTCMilliseconds() !== 0) {
    return false;
  }

  const dateStr = getIstDateString(slotStartUtc);
  const timeHHMM = getIstTimeHHMM(slotStartUtc);
  const weekday = getIstWeekday(dateStr);
  const slotMin = timeToMinutes(timeHHMM);

  return schedules.some((w) => {
    if (w.weekday !== weekday) return false;
    if (
      !isValidTimeString(w.startTime) ||
      !isValidTimeString(w.endTime) ||
      !Number.isInteger(w.slotMinutes) ||
      w.slotMinutes <= 0
    ) {
      return false;
    }
    const startMin = timeToMinutes(w.startTime);
    const endMin = timeToMinutes(w.endTime);
    if (endMin <= startMin) return false;
    if (slotMin < startMin || slotMin + w.slotMinutes > endMin) return false;
    return (slotMin - startMin) % w.slotMinutes === 0;
  });
}

/**
 * Summarizes weekly schedule windows into readable day groups for display on public pages.
 */
export function summarizeWeeklySchedule(
  schedules: ScheduleWindow[]
): Array<{ weekday: number; dayName: string; hours: string }> {
  return WEEKDAY_NAMES.map((dayName, weekday) => {
    const windows = schedules
      .filter((w) => w.weekday === weekday)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

    if (windows.length === 0) {
      return { weekday, dayName, hours: "Closed" };
    }

    const hours = windows
      .map(
        (w) =>
          `${formatTime12Hour(w.startTime)} – ${formatTime12Hour(w.endTime)}`
      )
      .join(", ");
    return { weekday, dayName, hours };
  });
}

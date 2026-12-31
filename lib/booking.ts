import { prisma } from "@/lib/db";
import {
  dateStringToDbDate,
  formatIstDate,
  formatIstTime,
  getIstDateString,
  getIstDayBoundsUtc,
  isSlotWithinSchedule,
} from "@/lib/slots";
import {
  generateCancelKey,
  isPrismaUniqueViolation,
} from "@/lib/security";
import { sendBookingConfirmationStub } from "@/lib/notify";

export class BookingError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export interface BookAppointmentInput {
  doctorId: string;
  patientName: string;
  phone: string;
  slotStart: Date;
  source: "online" | "walk_in";
  consentAt: Date | null;
  now?: Date;
  minLeadMinutes?: number;
  maxAdvanceDays?: number;
}

export interface BookAppointmentResult {
  id: string;
  doctorId: string;
  doctorName: string;
  tokenNo: number;
  tokenDate: string;
  slotStartUtc: string;
  slotDateLabel: string;
  slotTimeLabel: string;
  status: "booked";
  cancelUrl: string | null;
  cancelKey: string | null;
}

function getAppBaseUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.AUTH_URL ||
    "http://localhost:3000";
  return configured.replace(/\/+$/, "");
}

export async function createAppointmentTransaction(
  input: BookAppointmentInput
): Promise<BookAppointmentResult> {
  const now = input.now ?? new Date();
  const minLeadMinutes = input.minLeadMinutes ?? (input.source === "online" ? 15 : 0);
  const maxAdvanceDays = input.maxAdvanceDays ?? 30;

  if (Number.isNaN(input.slotStart.getTime())) {
    throw new BookingError(400, "Invalid appointment slot timestamp.");
  }

  if (input.source === "online") {
    const minAllowedMs = now.getTime() + minLeadMinutes * 60 * 1000;
    if (input.slotStart.getTime() <= minAllowedMs) {
      throw new BookingError(
        400,
        "Selected time slot has already passed or is too close to the current time."
      );
    }
    const maxAllowedMs = now.getTime() + (maxAdvanceDays + 1) * 24 * 60 * 60 * 1000;
    if (input.slotStart.getTime() > maxAllowedMs) {
      throw new BookingError(
        400,
        `Appointments can only be booked up to ${maxAdvanceDays} days in advance.`
      );
    }
  }

  const doctor = await prisma.doctor.findUnique({
    where: { id: input.doctorId },
    include: { schedules: true },
  });

  if (!doctor || !doctor.active) {
    throw new BookingError(404, "Selected doctor was not found or is inactive.");
  }

  const dateStr = getIstDateString(input.slotStart);
  const tokenDate = dateStringToDbDate(dateStr);

  if (input.source === "online") {
    const leave = await prisma.leave.findUnique({
      where: {
        doctorId_date: {
          doctorId: doctor.id,
          date: tokenDate,
        },
      },
    });
    if (leave) {
      throw new BookingError(409, "Doctor is on leave on the selected date.");
    }

    const scheduleWindows = doctor.schedules.map((s) => ({
      weekday: s.weekday,
      startTime: s.startTime,
      endTime: s.endTime,
      slotMinutes: s.slotMinutes,
    }));

    if (!isSlotWithinSchedule(input.slotStart, scheduleWindows, false)) {
      throw new BookingError(
        400,
        "Selected slot does not match the doctor's available schedule."
      );
    }
  }

  const cancelToken = input.source === "online" ? generateCancelKey() : null;
  const maxAttempts = 4;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const created = await prisma.$transaction(async (tx) => {
        // Quick friendly check inside tx (final defense is always the DB partial unique index).
        const existingActive = await tx.appointment.findFirst({
          where: {
            doctorId: doctor.id,
            slotStart: input.slotStart,
            status: { not: "cancelled" },
          },
          select: { id: true },
        });
        if (existingActive) {
          throw new BookingError(
            409,
            "This slot has already been booked. Please choose another available slot."
          );
        }

        const latestToken = await tx.appointment.aggregate({
          where: {
            doctorId: doctor.id,
            tokenDate,
          },
          _max: { tokenNo: true },
        });
        const nextTokenNo = (latestToken._max.tokenNo ?? 0) + 1;

        return tx.appointment.create({
          data: {
            doctorId: doctor.id,
            patientName: input.patientName,
            phone: input.phone,
            slotStart: input.slotStart,
            tokenDate,
            tokenNo: nextTokenNo,
            source: input.source,
            status: "booked",
            consentAt: input.consentAt,
            cancelKey: cancelToken?.hash ?? null,
          },
          select: {
            id: true,
            doctorId: true,
            tokenNo: true,
            slotStart: true,
          },
        });
      });

      const slotDateLabel = formatIstDate(created.slotStart);
      const slotTimeLabel = formatIstTime(created.slotStart);
      const cancelUrl = cancelToken
        ? `${getAppBaseUrl()}/appointment/cancel?id=${encodeURIComponent(
            created.id
          )}&key=${encodeURIComponent(cancelToken.raw)}`
        : null;

      if (cancelUrl) {
        await sendBookingConfirmationStub({
          appointmentId: created.id,
          tokenNo: created.tokenNo,
          doctorName: doctor.name,
          patientName: input.patientName,
          phone: input.phone,
          slotLabelIst: `${slotDateLabel}, ${slotTimeLabel} IST`,
          cancelUrl,
        });
      }

      return {
        id: created.id,
        doctorId: created.doctorId,
        doctorName: doctor.name,
        tokenNo: created.tokenNo,
        tokenDate: dateStr,
        slotStartUtc: created.slotStart.toISOString(),
        slotDateLabel,
        slotTimeLabel,
        status: "booked",
        cancelUrl,
        cancelKey: cancelToken?.raw ?? null,
      };
    } catch (err) {
      if (err instanceof BookingError) throw err;
      if (isPrismaUniqueViolation(err)) {
        // Distinguish slot collision vs concurrent token_no collision on a different slot.
        const slotTaken = await prisma.appointment.findFirst({
          where: {
            doctorId: doctor.id,
            slotStart: input.slotStart,
            status: { not: "cancelled" },
          },
          select: { id: true },
        });
        if (slotTaken) {
          throw new BookingError(
            409,
            "This slot has already been booked. Please choose another available slot."
          );
        }
        if (attempt < maxAttempts) {
          continue;
        }
        throw new BookingError(
          409,
          "High booking traffic right now. Please try submitting again."
        );
      }
      throw err;
    }
  }

  throw new BookingError(
    409,
    "Unable to complete booking due to a concurrent update. Please try again."
  );
}

/**
 * Finds the next unoccupied 1-minute-aligned timestamp for a walk-in patient
 * when staff does not select a specific scheduled slot.
 */
export async function findNextWalkInSlot(
  doctorId: string,
  dateStr: string,
  now: Date = new Date()
): Promise<Date> {
  const { startUtc, endUtc } = getIstDayBoundsUtc(dateStr);
  const roundedNow = new Date(Math.ceil(now.getTime() / 60000) * 60000);
  let candidateMs =
    dateStr === getIstDateString(now)
      ? Math.max(roundedNow.getTime(), startUtc.getTime())
      : startUtc.getTime() + 9 * 60 * 60 * 1000; // 09:00 IST fallback for non-today

  const existing = await prisma.appointment.findMany({
    where: {
      doctorId,
      slotStart: { gte: startUtc, lt: endUtc },
      status: { not: "cancelled" },
    },
    select: { slotStart: true },
  });
  const occupied = new Set(existing.map((e) => e.slotStart.getTime()));

  while (occupied.has(candidateMs) && candidateMs < endUtc.getTime()) {
    candidateMs += 60000;
  }
  return new Date(candidateMs);
}

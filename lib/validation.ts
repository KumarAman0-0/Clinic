import { z } from "zod";
import { isValidDateString, isValidTimeString, timeToMinutes } from "@/lib/slots";

/**
 * Formats Zod validation issues into a simple field -> message map
 * (compatible with Zod v3 and v4).
 */
export function formatZodErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_form";
    if (!fields[key]) {
      fields[key] = issue.message;
    }
  }
  return fields;
}

/**
 * Normalizes an Indian phone number to a canonical 10-digit string (digits only).
 * Accepts forms like "9876543210", "+91 98765 43210", "09876543210", or "919876543210".
 */
export function normalizeIndianPhone(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

export const indianPhoneSchema = z
  .string()
  .trim()
  .min(10, "Enter a valid 10-digit mobile number.")
  .max(20, "Phone number is too long.")
  .transform(normalizeIndianPhone)
  .refine((val) => /^[6-9]\d{9}$/.test(val), {
    message: "Enter a valid 10-digit Indian mobile number (starting with 6–9).",
  });

export const dateStringSchema = z
  .string()
  .trim()
  .refine(isValidDateString, { message: "Use a valid YYYY-MM-DD date." });

export const timeStringSchema = z
  .string()
  .trim()
  .refine(isValidTimeString, { message: "Use a valid HH:mm time (24-hour IST)." });

export const createAppointmentSchema = z.object({
  doctorId: z.string().trim().min(1, "Please select a doctor."),
  patientName: z
    .string()
    .trim()
    .min(2, "Please enter the patient's full name.")
    .max(80, "Patient name must be 80 characters or fewer.")
    .regex(
      /^[A-Za-z\u0900-\u097F .'-]+$/,
      "Name can contain letters, spaces, dots, hyphens, and apostrophes."
    ),
  phone: indianPhoneSchema,
  slotStart: z
    .string()
    .trim()
    .refine((val) => !Number.isNaN(new Date(val).getTime()) && val.endsWith("Z"), {
      message: "Invalid appointment slot timestamp.",
    }),
  consent: z.literal(true, {
    message: "Please confirm consent to store your contact details for this booking.",
  }),
  turnstileToken: z.string().trim().optional(),
});

export const cancelAppointmentSchema = z.object({
  cancelKey: z.string().trim().min(16, "Invalid cancellation key.").max(256),
});

export const APPOINTMENT_STATUSES = [
  "booked",
  "arrived",
  "done",
  "cancelled",
  "no-show",
] as const;

export type AppointmentStatusInput = (typeof APPOINTMENT_STATUSES)[number];

export const updateAppointmentStatusSchema = z.object({
  status: z.enum(APPOINTMENT_STATUSES),
});

export const createWalkInSchema = z.object({
  doctorId: z.string().trim().min(1, "Please select a doctor."),
  patientName: z
    .string()
    .trim()
    .min(2, "Please enter the patient's name.")
    .max(80, "Patient name must be 80 characters or fewer."),
  phone: indianPhoneSchema,
  slotStart: z
    .string()
    .trim()
    .refine((val) => !Number.isNaN(new Date(val).getTime()), {
      message: "Invalid slot timestamp.",
    })
    .optional(),
  date: dateStringSchema.optional(),
});

export const scheduleWindowSchema = z
  .object({
    weekday: z.number().int().min(0).max(6),
    startTime: timeStringSchema,
    endTime: timeStringSchema,
    slotMinutes: z.number().int().min(5).max(120),
  })
  .refine(
    (w) => timeToMinutes(w.endTime) - timeToMinutes(w.startTime) >= w.slotMinutes,
    {
      message: "End time must be at least one slot after start time.",
    }
  );

export const updateScheduleSchema = z.object({
  doctorId: z.string().trim().min(1, "Doctor ID is required."),
  schedules: z.array(scheduleWindowSchema).max(28),
  leaves: z
    .array(
      z.object({
        date: dateStringSchema,
        reason: z.string().trim().max(120).optional().nullable(),
      })
    )
    .max(365),
});

export const serviceInputSchema = z.object({
  id: z.string().trim().min(1).optional(),
  name: z.string().trim().min(2, "Service name is required.").max(120),
  description: z.string().trim().max(500).optional().nullable(),
  fee: z
    .number()
    .int()
    .min(0, "Fee cannot be negative.")
    .max(1000000)
    .optional()
    .nullable(),
  active: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(9999).default(0),
});

export const updateSettingsSchema = z.object({
  name: z.string().trim().min(2, "Clinic name is required.").max(120),
  address: z.string().trim().min(5, "Address is required.").max(400),
  phone: z.string().trim().min(5, "Phone field is required.").max(60),
  whatsapp: z.string().trim().max(60).optional().default(""),
  email: z.string().trim().max(120).optional().default(""),
  cmoRegNumber: z
    .string()
    .trim()
    .min(2, "CMO registration number (or placeholder) is required.")
    .max(100),
  mapUrl: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .default("")
    .refine(
      (val) => {
        if (!val) return true;
        try {
          const parsed = new URL(val);
          return parsed.protocol === "https:";
        } catch {
          return false;
        }
      },
      { message: "Map embed URL must start with https://" }
    ),
  timingsSummary: z.string().trim().max(240).optional().default(""),
  privacyRetentionPeriod: z.string().trim().max(240).optional().default(""),
  grievanceContact: z.string().trim().max(240).optional().default(""),
});

export const createStaffSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
  password: z
    .string()
    .min(10, "Password must be at least 10 characters long.")
    .max(128),
  role: z.enum(["admin", "receptionist"]),
});

export const updateStaffSchema = z.object({
  id: z.string().trim().min(1),
  role: z.enum(["admin", "receptionist"]).optional(),
  active: z.boolean().optional(),
  password: z.string().min(10).max(128).optional(),
});

export const updateDoctorSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(2).max(120),
  qualification: z.string().trim().min(2).max(160),
  speciality: z.string().trim().min(2).max(120),
  council: z.string().trim().min(2).max(120),
  regNumber: z.string().trim().min(2).max(100),
  fee: z.number().int().min(0).max(1000000).optional().nullable(),
  bio: z.string().trim().max(1000).optional().nullable(),
});

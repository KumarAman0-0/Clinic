import { cache } from "react";
import { prisma } from "@/lib/db";
import {
  DEMO_CLINIC_SETTINGS,
  DEMO_DOCTORS,
  DEMO_SERVICES,
} from "@/lib/demo-data";
import type { ScheduleWindow } from "@/lib/slots";

export interface PublicClinicSettings {
  name: string;
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  cmoRegNumber: string;
  mapUrl: string;
  timingsSummary: string;
  privacyRetentionPeriod: string;
  grievanceContact: string;
  isFromDb: boolean;
}

export interface PublicDoctor {
  id: string;
  name: string;
  qualification: string;
  speciality: string;
  council: string;
  regNumber: string;
  fee: number | null;
  bio: string | null;
  schedules: ScheduleWindow[];
}

export interface PublicService {
  id: string;
  name: string;
  description: string | null;
  fee: number | null;
}

const FALLBACK_SETTINGS: PublicClinicSettings = {
  ...DEMO_CLINIC_SETTINGS,
  isFromDb: false,
};

const FALLBACK_DOCTORS: PublicDoctor[] = DEMO_DOCTORS.map((d) => ({
  id: d.id,
  name: d.name,
  qualification: d.qualification,
  speciality: d.speciality,
  council: d.council,
  regNumber: d.regNumber,
  fee: d.fee,
  bio: d.bio,
  schedules: d.schedules,
}));

const FALLBACK_SERVICES: PublicService[] = DEMO_SERVICES.map((s) => ({
  id: s.id,
  name: s.name,
  description: s.description,
  fee: s.fee,
}));

export const getClinicSettings = cache(async (): Promise<PublicClinicSettings> => {
  if (!process.env.DATABASE_URL) {
    return FALLBACK_SETTINGS;
  }
  try {
    const row = await prisma.clinicSettings.findUnique({ where: { id: 1 } });
    if (!row) return FALLBACK_SETTINGS;
    return {
      name: row.name,
      address: row.address,
      phone: row.phone,
      whatsapp: row.whatsapp,
      email: row.email,
      cmoRegNumber: row.cmoRegNumber,
      mapUrl: row.mapUrl,
      timingsSummary: row.timingsSummary,
      privacyRetentionPeriod: row.privacyRetentionPeriod,
      grievanceContact: row.grievanceContact,
      isFromDb: true,
    };
  } catch {
    return FALLBACK_SETTINGS;
  }
});

export const getActiveDoctors = cache(async (): Promise<PublicDoctor[]> => {
  if (!process.env.DATABASE_URL) {
    return FALLBACK_DOCTORS;
  }
  try {
    const doctors = await prisma.doctor.findMany({
      where: { active: true },
      orderBy: { createdAt: "asc" },
      include: {
        schedules: {
          orderBy: [{ weekday: "asc" }, { startTime: "asc" }],
        },
      },
    });
    if (doctors.length === 0) return [];
    return doctors.map((d) => ({
      id: d.id,
      name: d.name,
      qualification: d.qualification,
      speciality: d.speciality,
      council: d.council,
      regNumber: d.regNumber,
      fee: d.fee,
      bio: d.bio,
      schedules: d.schedules.map((s) => ({
        weekday: s.weekday,
        startTime: s.startTime,
        endTime: s.endTime,
        slotMinutes: s.slotMinutes,
      })),
    }));
  } catch {
    return FALLBACK_DOCTORS;
  }
});

export const getActiveServices = cache(async (): Promise<PublicService[]> => {
  if (!process.env.DATABASE_URL) {
    return FALLBACK_SERVICES;
  }
  try {
    const services = await prisma.service.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
    return services.map((s) => ({
      id: s.id,
      name: s.name,
      description: s.description,
      fee: s.fee,
    }));
  } catch {
    return FALLBACK_SERVICES;
  }
});

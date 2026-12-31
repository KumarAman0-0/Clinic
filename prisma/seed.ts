import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  DEMO_CLINIC_SETTINGS,
  DEMO_DOCTORS,
  DEMO_SERVICES,
} from "../lib/demo-data";
import {
  dateStringToDbDate,
  getIstDateString,
  getNextIstDateStrings,
  istDateTimeToUtc,
} from "../lib/slots";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = (
    process.env.SEED_ADMIN_EMAIL || "admin@gomticlinic.example"
  ).toLowerCase();
  const adminPassword =
    process.env.SEED_ADMIN_PASSWORD || "ChangeMeBeforeUse!123";
  const adminName = process.env.SEED_ADMIN_NAME || "Clinic Admin (Demo)";

  const receptionistEmail = (
    process.env.SEED_RECEPTIONIST_EMAIL || "desk@gomticlinic.example"
  ).toLowerCase();
  const receptionistPassword =
    process.env.SEED_RECEPTIONIST_PASSWORD || "DeskChangeMe!123";

  const [adminHash, deskHash] = await Promise.all([
    bcrypt.hash(adminPassword, 12),
    bcrypt.hash(receptionistPassword, 12),
  ]);

  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash: adminHash,
      role: "admin",
      active: true,
    },
  });

  await prisma.user.upsert({
    where: { email: receptionistEmail },
    update: {},
    create: {
      name: "Front Desk Staff (Demo)",
      email: receptionistEmail,
      passwordHash: deskHash,
      role: "receptionist",
      active: true,
    },
  });

  await prisma.clinicSettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      name: DEMO_CLINIC_SETTINGS.name,
      address: DEMO_CLINIC_SETTINGS.address,
      phone: DEMO_CLINIC_SETTINGS.phone,
      whatsapp: DEMO_CLINIC_SETTINGS.whatsapp,
      email: DEMO_CLINIC_SETTINGS.email,
      cmoRegNumber: DEMO_CLINIC_SETTINGS.cmoRegNumber,
      mapUrl: DEMO_CLINIC_SETTINGS.mapUrl,
      timingsSummary: DEMO_CLINIC_SETTINGS.timingsSummary,
      privacyRetentionPeriod: DEMO_CLINIC_SETTINGS.privacyRetentionPeriod,
      grievanceContact: DEMO_CLINIC_SETTINGS.grievanceContact,
    },
  });

  // Seed 3 clearly marked fictional demo doctors with Mon–Sat non-overlapping schedules.
  const seededDoctorIds: string[] = [];
  for (const doc of DEMO_DOCTORS) {
    const existing = await prisma.doctor.findUnique({ where: { id: doc.id } });
    if (!existing) {
      await prisma.doctor.create({
        data: {
          id: doc.id,
          name: doc.name,
          qualification: doc.qualification,
          speciality: doc.speciality,
          council: doc.council,
          regNumber: doc.regNumber,
          fee: doc.fee,
          bio: doc.bio,
          active: true,
        },
      });
      await prisma.schedule.createMany({
        data: doc.schedules.map((s) => ({
          doctorId: doc.id,
          weekday: s.weekday,
          startTime: s.startTime,
          endTime: s.endTime,
          slotMinutes: s.slotMinutes,
        })),
      });
    }
    seededDoctorIds.push(doc.id);
  }

  // Seed 6 factual outpatient services with sample INR fees.
  for (const svc of DEMO_SERVICES) {
    const existing = await prisma.service.findUnique({ where: { id: svc.id } });
    if (!existing) {
      await prisma.service.create({
        data: {
          id: svc.id,
          name: svc.name,
          description: svc.description,
          fee: svc.fee,
          active: true,
          sortOrder: svc.sortOrder,
        },
      });
    }
  }

  // Seed 2 upcoming sample leave dates so /admin/schedule and /api/slots show leave handling.
  const upcomingDates = getNextIstDateStrings(15);
  const sampleLeave1 = upcomingDates[10];
  const sampleLeave2 = upcomingDates[14];
  if (sampleLeave1 && seededDoctorIds[0]) {
    await prisma.leave.upsert({
      where: {
        doctorId_date: {
          doctorId: seededDoctorIds[0],
          date: dateStringToDbDate(sampleLeave1),
        },
      },
      update: {},
      create: {
        doctorId: seededDoctorIds[0],
        date: dateStringToDbDate(sampleLeave1),
        reason: "Sample Leave (Demo)",
      },
    });
  }
  if (sampleLeave2 && seededDoctorIds[1]) {
    await prisma.leave.upsert({
      where: {
        doctorId_date: {
          doctorId: seededDoctorIds[1],
          date: dateStringToDbDate(sampleLeave2),
        },
      },
      update: {},
      create: {
        doctorId: seededDoctorIds[1],
        date: dateStringToDbDate(sampleLeave2),
        reason: "Clinic Holiday (Demo)",
      },
    });
  }

  // Seed 6 sample appointments for today's IST date so /admin/dashboard queue bar is populated.
  const existingAppointments = await prisma.appointment.count();
  if (existingAppointments === 0 && seededDoctorIds[0]) {
    const todayStr = getIstDateString(new Date());
    const tokenDate = dateStringToDbDate(todayStr);
    const sampleQueue: Array<{
      id: string;
      patientName: string;
      phone: string;
      time: string;
      tokenNo: number;
      source: "online" | "walk_in";
      status: "booked" | "arrived" | "done";
    }> = [
      { id: "demo-appt-1", patientName: "Sample Patient 1 (Demo)", phone: "0000000001", time: "09:30", tokenNo: 1, source: "online", status: "done" },
      { id: "demo-appt-2", patientName: "Sample Patient 2 (Demo)", phone: "0000000002", time: "09:45", tokenNo: 2, source: "online", status: "arrived" },
      { id: "demo-appt-3", patientName: "Sample Patient 3 (Demo)", phone: "0000000003", time: "10:00", tokenNo: 3, source: "walk_in", status: "arrived" },
      { id: "demo-appt-4", patientName: "Sample Patient 4 (Demo)", phone: "0000000004", time: "10:15", tokenNo: 4, source: "online", status: "booked" },
      { id: "demo-appt-5", patientName: "Sample Patient 5 (Demo)", phone: "0000000005", time: "10:30", tokenNo: 5, source: "online", status: "booked" },
      { id: "demo-appt-6", patientName: "Sample Patient 6 (Demo)", phone: "0000000006", time: "10:45", tokenNo: 6, source: "walk_in", status: "booked" },
    ];

    await prisma.appointment.createMany({
      data: sampleQueue.map((item) => ({
        id: item.id,
        doctorId: seededDoctorIds[0],
        patientName: item.patientName,
        phone: item.phone,
        slotStart: istDateTimeToUtc(todayStr, item.time),
        tokenDate,
        tokenNo: item.tokenNo,
        source: item.source,
        status: item.status,
        consentAt: new Date(),
      })),
    });
  }

  // Seed 2 initial audit log records so /admin/settings → Audit Log isn't blank.
  const existingLogs = await prisma.auditLog.count();
  if (existingLogs === 0) {
    await prisma.auditLog.createMany({
      data: [
        {
          userId: adminUser.id,
          action: "settings.seeded_demo",
          entityType: "clinic_settings",
          recordId: "1",
          metadata: { note: "Initial fictional demo clinic details seeded" },
        },
        {
          userId: adminUser.id,
          action: "schedule.seeded_demo",
          entityType: "doctor",
          recordId: seededDoctorIds[0] ?? null,
          metadata: { doctorCount: seededDoctorIds.length },
        },
      ],
    });
  }

  console.log("Demo seed completed:");
  console.log(`  Admin login:        ${adminEmail}`);
  console.log(`  Receptionist login: ${receptionistEmail}`);
  console.log(`  Doctors seeded:     ${seededDoctorIds.length}`);
  console.log(`  Services seeded:    ${DEMO_SERVICES.length}`);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

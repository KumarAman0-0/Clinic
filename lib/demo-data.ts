import type { ScheduleWindow } from "@/lib/slots";

/**
 * Clearly marked fictional DEMO data used when PostgreSQL is not connected yet
 * AND by prisma/seed.ts for initial local setup.
 *
 * SAFETY RULE: Never use real-looking registration numbers, phone numbers, or
 * real emails here. Every placeholder uses DEMO- / (Demo) / +91 00000 00000 /
 * RFC .example addresses. Replace all details via Admin → Settings before launch.
 */

export const DEMO_CLINIC_SETTINGS = {
  name: "Gomti Family Clinic (Demo)",
  address:
    "12, Demo Lane, Civil Lines, Lucknow, Uttar Pradesh - 226001 (Sample Address)",
  phone: "+91 00000 00000",
  whatsapp: "+91 00000 00000",
  email: "demo@gomticlinic.example",
  cmoRegNumber: "DEMO-CMO-UP-00000",
  mapUrl:
    "https://www.openstreetmap.org/export/embed.html?bbox=80.9300%2C26.8420%2C80.9600%2C26.8620&layer=mapnik&marker=26.8520%2C80.9450",
  timingsSummary:
    "Mon–Sat · 9:30 AM – 1:00 PM & 5:00 PM – 8:00 PM IST (Sunday Closed)",
  privacyRetentionPeriod:
    "12 months after appointment date (sample — confirm with legal advisor before launch)",
  grievanceContact:
    "Clinic Data Contact (Demo) · privacy@gomticlinic.example",
};

export interface DemoDoctorSeed {
  id: string;
  name: string;
  qualification: string;
  speciality: string;
  council: string;
  regNumber: string;
  fee: number;
  bio: string;
  schedules: ScheduleWindow[];
}

export const DEMO_DOCTORS: DemoDoctorSeed[] = [
  {
    id: "demo-doc-verma",
    name: "Dr. Rajesh Kumar Verma (Demo)",
    qualification: "General Physician Qualification (Demo)",
    speciality: "General Medicine",
    council: "Uttar Pradesh Medical Council (Demo)",
    regNumber: "DEMO-REG-0001",
    fee: 500,
    bio: "Sample fictional doctor profile for layout preview. Looks after routine fever, diabetes, and blood pressure follow-up visits during morning OPD hours. Replace with real verified profile in Admin → Settings.",
    schedules: [
      { weekday: 1, startTime: "09:30", endTime: "13:00", slotMinutes: 15 },
      { weekday: 3, startTime: "09:30", endTime: "13:00", slotMinutes: 15 },
      { weekday: 5, startTime: "09:30", endTime: "13:00", slotMinutes: 15 },
      { weekday: 6, startTime: "17:00", endTime: "19:30", slotMinutes: 15 },
    ],
  },
  {
    id: "demo-doc-sharma",
    name: "Dr. Priya Sharma (Demo)",
    qualification: "Pediatrics Qualification (Demo)",
    speciality: "Pediatrics",
    council: "Uttar Pradesh Medical Council (Demo)",
    regNumber: "DEMO-REG-0002",
    fee: 550,
    bio: "Sample fictional doctor profile for layout preview. Sees children for routine growth checks, immunization guidance, and seasonal illness during evening OPD hours. Replace before launch.",
    schedules: [
      { weekday: 1, startTime: "17:00", endTime: "20:00", slotMinutes: 15 },
      { weekday: 2, startTime: "17:00", endTime: "20:00", slotMinutes: 15 },
      { weekday: 3, startTime: "17:00", endTime: "20:00", slotMinutes: 15 },
      { weekday: 4, startTime: "17:00", endTime: "20:00", slotMinutes: 15 },
    ],
  },
  {
    id: "demo-doc-nair",
    name: "Dr. Meera Nair (Demo)",
    qualification: "Family Care Qualification (Demo)",
    speciality: "Women's & Senior Care",
    council: "Uttar Pradesh Medical Council (Demo)",
    regNumber: "DEMO-REG-0003",
    fee: 600,
    bio: "Sample fictional doctor profile for layout preview. Handles routine women's health consultations and senior citizen medicine reviews on alternate days. Replace with verified details before launch.",
    schedules: [
      { weekday: 2, startTime: "09:30", endTime: "13:00", slotMinutes: 20 },
      { weekday: 4, startTime: "09:30", endTime: "13:00", slotMinutes: 20 },
      { weekday: 5, startTime: "17:00", endTime: "20:00", slotMinutes: 20 },
      { weekday: 6, startTime: "09:30", endTime: "13:00", slotMinutes: 20 },
    ],
  },
];

export interface DemoServiceSeed {
  id: string;
  name: string;
  description: string;
  fee: number;
  sortOrder: number;
}

export const DEMO_SERVICES: DemoServiceSeed[] = [
  {
    id: "demo-svc-1",
    name: "General OPD Consultation",
    description:
      "Routine outpatient evaluation for fever, cough, infections, and everyday medical concerns (sample fee).",
    fee: 500,
    sortOrder: 1,
  },
  {
    id: "demo-svc-2",
    name: "Follow-up Consultation",
    description:
      "Review visit within 7 days of an initial consultation with previous prescription or reports (sample fee).",
    fee: 300,
    sortOrder: 2,
  },
  {
    id: "demo-svc-3",
    name: "Pediatric Check-up & Growth Review",
    description:
      "Outpatient check-up for infants and children including routine growth tracking and vaccine guidance (sample fee).",
    fee: 550,
    sortOrder: 3,
  },
  {
    id: "demo-svc-4",
    name: "Blood Pressure & Blood Sugar Screening",
    description:
      "In-clinic digital BP check and capillary blood glucose reading during OPD hours (sample fee).",
    fee: 200,
    sortOrder: 4,
  },
  {
    id: "demo-svc-5",
    name: "Senior Citizen Medicine Review",
    description:
      "Scheduled review of ongoing prescriptions and routine monitoring for older adults (sample fee).",
    fee: 600,
    sortOrder: 5,
  },
  {
    id: "demo-svc-6",
    name: "Basic Dressing & Nebulization",
    description:
      "Minor outpatient wound dressing or supervised nebulization as advised by the doctor (sample fee).",
    fee: 250,
    sortOrder: 6,
  },
];

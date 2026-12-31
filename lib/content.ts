import { DEMO_CLINIC_SETTINGS } from "@/lib/demo-data";

/**
 * Clearly marked fictional demo content and compliance constants.
 * Replace demo details via Admin → Settings or directly in lib/demo-data.ts
 * before production launch. Never invent real registration numbers or qualifications.
 */

export const EMERGENCY_NOTICE =
  "In an emergency call 108 or go to the nearest hospital.";

export const PLACEHOLDER_CLINIC_SETTINGS = { ...DEMO_CLINIC_SETTINGS };

export interface HealthArticle {
  slug: string;
  title: string;
  summary: string;
  category: string;
  publishedLabel: string;
  authorName: string;
  authorQualification: string;
  authorCouncil: string;
  authorRegNumber: string;
  sections: Array<{
    heading: string;
    paragraphs: string[];
  }>;
}

/**
 * Educational health articles.
 * Compliance note:
 * - Always display the reviewing/author doctor's name, qualification, and registration number.
 * - Do NOT place any booking button or promotional CTA on /health pages.
 * - Replace sample drafts with doctor-reviewed articles before launch.
 */
export const HEALTH_ARTICLES: HealthArticle[] = [
  {
    slug: "preparing-for-your-clinic-visit",
    title: "How to Prepare for an Outpatient Clinic Visit",
    summary:
      "A practical checklist of documents and information patients may bring for a routine consultation.",
    category: "General Guidance",
    publishedLabel: "Sample draft · Pending real doctor review",
    authorName: "Dr. Rajesh Kumar Verma (Demo)",
    authorQualification: "General Physician Qualification (Demo)",
    authorCouncil: "Uttar Pradesh Medical Council (Demo)",
    authorRegNumber: "DEMO-REG-0001",
    sections: [
      {
        heading: "What to bring with you",
        paragraphs: [
          "Carrying previous prescriptions, discharge summaries, and recent laboratory reports helps the clinician review your medical history accurately during an outpatient visit.",
          "If you take regular medicines, bring the list of medicine names and dosages or keep photographs of the strips on your phone for quick reference.",
        ],
      },
      {
        heading: "Questions to note down",
        paragraphs: [
          "Before arriving, note when your symptoms started, whether they have changed over time, and any known drug or food allergies.",
          "When booking online, please avoid entering medical history details in the booking form; share them directly with the doctor during consultation.",
        ],
      },
      {
        heading: "When to seek urgent care",
        paragraphs: [
          "Routine outpatient clinics are not equipped for life-threatening emergencies such as severe chest pain, breathing difficulty, sudden weakness, uncontrolled bleeding, or loss of consciousness.",
          EMERGENCY_NOTICE,
        ],
      },
    ],
  },
  {
    slug: "seasonal-fever-hydration-basics",
    title: "Basic Hydration and Fever Care Guidance",
    summary:
      "General patient-education notes on staying hydrated during mild seasonal illness and when to consult a qualified physician.",
    category: "Patient Education",
    publishedLabel: "Sample draft · Pending real doctor review",
    authorName: "Dr. Priya Sharma (Demo)",
    authorQualification: "Pediatrics Qualification (Demo)",
    authorCouncil: "Uttar Pradesh Medical Council (Demo)",
    authorRegNumber: "DEMO-REG-0002",
    sections: [
      {
        heading: "Rest and fluids",
        paragraphs: [
          "Mild viral fevers commonly cause fluid loss through sweating and reduced appetite. Sipping clean drinking water, oral rehydration solution (ORS) prepared as directed on the packet, or clear soups in small amounts supports hydration.",
          "Do not start antibiotics or leftover prescription medicines without consulting a registered medical practitioner.",
        ],
      },
      {
        heading: "Monitoring symptoms",
        paragraphs: [
          "Recording temperature readings with the time of day can help your doctor assess the pattern of fever during consultation.",
          "Seek prompt medical evaluation if a fever persists beyond a few days, affects very young children, older adults, pregnant individuals, or people with chronic conditions.",
        ],
      },
      {
        heading: "Warning signs requiring emergency care",
        paragraphs: [
          "Seek immediate emergency hospital care for persistent vomiting, confusion, severe drowsiness, difficulty breathing, seizures, stiff neck, or reduced urine output.",
          EMERGENCY_NOTICE,
        ],
      },
    ],
  },
  {
    slug: "safe-medicine-storage-at-home",
    title: "Safe Storage and Disposal of Medicines at Home",
    summary:
      "Simple steps to store everyday medicines safely, prevent accidental ingestion, and check expiry dates.",
    category: "Medication Safety",
    publishedLabel: "Sample draft · Pending real doctor review",
    authorName: "Dr. Meera Nair (Demo)",
    authorQualification: "Family Care Qualification (Demo)",
    authorCouncil: "Uttar Pradesh Medical Council (Demo)",
    authorRegNumber: "DEMO-REG-0003",
    sections: [
      {
        heading: "Keep medicines dry and out of reach",
        paragraphs: [
          "Store medicines in a cool, dry place away from direct sunlight and kitchen or bathroom moisture, unless the label specifically advises refrigeration.",
          "Always store medicines high up or in a locked cabinet out of reach of children.",
        ],
      },
      {
        heading: "Check labels and expiry dates",
        paragraphs: [
          "Keep medicines in their original packaging so the name, strength, dosage instructions, and expiry date remain clearly readable.",
          "Avoid sharing prescription medicines with family members or friends even if symptoms appear similar.",
        ],
      },
    ],
  },
];

export function formatFee(fee: number | null | undefined): string {
  if (fee === null || fee === undefined) {
    return "[Fee to be updated]";
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(fee);
}

function isPlaceholderZeroPhone(digits: string): boolean {
  const local = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  return /^0+$/.test(local);
}

/**
 * Builds a safe wa.me click-to-chat URL only if the configured value contains
 * a valid non-placeholder 10-to-15 digit phone number (adds 91 prefix for bare 10-digit Indian numbers).
 */
export function buildWhatsAppUrl(
  rawPhone: string | null | undefined,
  message = "Hello, I would like information about clinic timings."
): string | null {
  if (!rawPhone) return null;
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15 || isPlaceholderZeroPhone(digits)) {
    return null;
  }
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

/**
 * Builds a safe tel: link only if configured value looks like a real non-dummy phone number.
 */
export function buildTelUrl(rawPhone: string | null | undefined): string | null {
  if (!rawPhone) return null;
  const cleaned = rawPhone.replace(/[^\d+]/g, "");
  const digits = cleaned.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15 || isPlaceholderZeroPhone(digits)) {
    return null;
  }
  return `tel:${cleaned}`;
}

/**
 * Validates embed URLs so only HTTPS Google Maps or OpenStreetMap embed URLs are rendered in an iframe.
 */
export function getSafeMapEmbedUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== "https:") return null;
    const isGoogleMaps =
      (parsed.hostname === "www.google.com" ||
        parsed.hostname === "google.com" ||
        parsed.hostname === "maps.google.com") &&
      parsed.pathname.includes("/maps");
    const isOsmEmbed =
      parsed.hostname === "www.openstreetmap.org" &&
      parsed.pathname.startsWith("/export/embed");
    if (!isGoogleMaps && !isOsmEmbed) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

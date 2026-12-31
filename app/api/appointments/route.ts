import { NextResponse } from "next/server";
import { BookingError, createAppointmentTransaction } from "@/lib/booking";
import {
  checkRateLimit,
  getClientIp,
  verifyTurnstileToken,
} from "@/lib/security";
import {
  createAppointmentSchema,
  formatZodErrors,
} from "@/lib/validation";

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const maxRequests = Number(process.env.BOOKING_RATE_LIMIT_MAX || 10);
  const windowSeconds = Number(
    process.env.BOOKING_RATE_LIMIT_WINDOW_SECONDS || 600
  );

  const rl = checkRateLimit(
    `book:${clientIp}`,
    Number.isFinite(maxRequests) && maxRequests > 0 ? maxRequests : 10,
    Number.isFinite(windowSeconds) && windowSeconds > 0 ? windowSeconds : 600
  );

  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: "Too many booking requests. Please wait a few minutes and try again.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = createAppointmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Please check the form fields and try again.",
        fields: formatZodErrors(parsed.error),
      },
      { status: 400 }
    );
  }

  const verification = await verifyTurnstileToken(
    parsed.data.turnstileToken,
    clientIp
  );
  if (!verification.ok) {
    return NextResponse.json(
      { error: verification.error || "Human verification failed." },
      { status: 400 }
    );
  }

  try {
    const result = await createAppointmentTransaction({
      doctorId: parsed.data.doctorId,
      patientName: parsed.data.patientName,
      phone: parsed.data.phone,
      slotStart: new Date(parsed.data.slotStart),
      source: "online",
      consentAt: new Date(),
    });

    return NextResponse.json(
      {
        appointment: {
          id: result.id,
          tokenNo: result.tokenNo,
          tokenDate: result.tokenDate,
          doctorId: result.doctorId,
          doctorName: result.doctorName,
          slotStartUtc: result.slotStartUtc,
          slotDateLabel: result.slotDateLabel,
          slotTimeLabel: result.slotTimeLabel,
          status: result.status,
          cancelUrl: result.cancelUrl,
          cancelKey: result.cancelKey,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error(
      "POST /api/appointments error:",
      err instanceof Error ? err.message : err
    );
    return NextResponse.json(
      { error: "Unable to create appointment right now. Please try again." },
      { status: 500 }
    );
  }
}

import crypto from "node:crypto";

/**
 * Generates an opaque cancel key returned once to the patient and a SHA-256 hex
 * digest stored in the database.
 */
export function generateCancelKey(): { raw: string; hash: string } {
  const raw = crypto.randomBytes(32).toString("base64url");
  return { raw, hash: hashCancelKey(raw) };
}

export function hashCancelKey(raw: string): string {
  return crypto.createHash("sha256").update(raw, "utf8").digest("hex");
}

/**
 * Constant-time comparison between a raw cancel key and its stored SHA-256 hex digest.
 */
export function verifyCancelKey(
  raw: string,
  storedHash: string | null | undefined
): boolean {
  if (!raw || !storedHash) return false;
  const candidate = hashCancelKey(raw);
  const a = Buffer.from(candidate, "hex");
  const b = Buffer.from(storedHash, "hex");
  if (a.length !== b.length || a.length === 0) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Extracts a best-effort client IP from reverse proxy headers.
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateBucket>();

/**
 * Simple fixed-window in-memory rate limiter suitable for single-instance VPS / local dev.
 * NOTE: For multi-instance serverless deployments (e.g. Vercel Pro), swap this store
 * with a shared store such as Upstash Redis or PostgreSQL advisory table.
 */
export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowSeconds: number,
  nowMs: number = Date.now()
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const windowMs = windowSeconds * 1000;

  // Periodic cleanup to avoid unbounded growth
  if (buckets.size > 5000) {
    for (const [k, v] of buckets.entries()) {
      if (v.resetAt <= nowMs) {
        buckets.delete(k);
      }
    }
  }

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= nowMs) {
    buckets.set(key, { count: 1, resetAt: nowMs + windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - 1),
      retryAfterSeconds: windowSeconds,
    };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - nowMs) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - nowMs) / 1000)),
  };
}

export function resetRateLimitBuckets(): void {
  buckets.clear();
}

/**
 * Verifies a Cloudflare Turnstile token server-side.
 * Fails closed in production when TURNSTILE_SECRET_KEY is missing unless
 * ALLOW_UNVERIFIED_BOOKINGS="true" is explicitly set for isolated local testing.
 */
export async function verifyTurnstileToken(
  token: string | undefined,
  remoteIp: string | undefined
): Promise<{ ok: boolean; error?: string; skipped?: boolean }> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();

  if (!secret) {
    const allowBypass =
      process.env.NODE_ENV !== "production" ||
      process.env.ALLOW_UNVERIFIED_BOOKINGS === "true";
    if (allowBypass) {
      return { ok: true, skipped: true };
    }
    return {
      ok: false,
      error: "Spam protection is not configured. Please contact the clinic by phone.",
    };
  }

  if (!token) {
    return { ok: false, error: "Please complete the human verification check." };
  }

  try {
    const body = new URLSearchParams();
    body.set("secret", secret);
    body.set("response", token);
    if (remoteIp && remoteIp !== "unknown") {
      body.set("remoteip", remoteIp);
    }

    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
        signal: AbortSignal.timeout(5000),
      }
    );

    if (!res.ok) {
      return {
        ok: false,
        error: "Verification service is temporarily unavailable. Please try again.",
      };
    }

    const data = (await res.json()) as { success?: boolean };
    if (data.success !== true) {
      return { ok: false, error: "Verification failed. Please try again." };
    }

    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Verification service is temporarily unavailable. Please try again.",
    };
  }
}

export function mapDbStatusToApi(status: string): "booked" | "arrived" | "done" | "cancelled" | "no-show" {
  if (status === "no_show" || status === "no-show") return "no-show";
  if (status === "arrived") return "arrived";
  if (status === "done") return "done";
  if (status === "cancelled") return "cancelled";
  return "booked";
}

export function mapApiStatusToDb(status: string): "booked" | "arrived" | "done" | "cancelled" | "no_show" {
  if (status === "no-show" || status === "no_show") return "no_show";
  if (status === "arrived") return "arrived";
  if (status === "done") return "done";
  if (status === "cancelled") return "cancelled";
  return "booked";
}

export function isPrismaUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const record = err as { code?: unknown; meta?: { code?: unknown } };
  if (record.code === "P2002" || record.code === "23505") return true;
  if (record.meta?.code === "23505") return true;
  return false;
}

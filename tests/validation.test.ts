import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildTelUrl,
  buildWhatsAppUrl,
  getSafeMapEmbedUrl,
} from "../lib/content";
import {
  checkRateLimit,
  generateCancelKey,
  resetRateLimitBuckets,
  verifyCancelKey,
} from "../lib/security";
import {
  createAppointmentSchema,
  indianPhoneSchema,
  updateScheduleSchema,
} from "../lib/validation";

describe("lib/validation & lib/security", () => {
  it("normalizes valid Indian mobile numbers and rejects invalid ones", () => {
    assert.equal(indianPhoneSchema.parse("+91 98765 43210"), "9876543210");
    assert.equal(indianPhoneSchema.parse("09876543210"), "9876543210");
    assert.equal(indianPhoneSchema.safeParse("1234567890").success, false);
    assert.equal(indianPhoneSchema.safeParse("98765").success, false);
  });

  it("requires explicit DPDP consent on appointment booking", () => {
    const missingConsent = createAppointmentSchema.safeParse({
      doctorId: "doc-1",
      patientName: "Asha Devi",
      phone: "9876543210",
      slotStart: "2027-01-04T04:00:00.000Z",
      consent: false,
    });
    assert.equal(missingConsent.success, false);

    const valid = createAppointmentSchema.safeParse({
      doctorId: "doc-1",
      patientName: "Asha Devi",
      phone: "+91 9876543210",
      slotStart: "2027-01-04T04:00:00.000Z",
      consent: true,
    });
    assert.equal(valid.success, true);
    if (valid.success) {
      assert.equal(valid.data.phone, "9876543210");
    }
  });

  it("rejects schedule window where endTime is before startTime", () => {
    const result = updateScheduleSchema.safeParse({
      doctorId: "doc-1",
      schedules: [
        { weekday: 1, startTime: "13:00", endTime: "09:00", slotMinutes: 15 },
      ],
      leaves: [],
    });
    assert.equal(result.success, false);
  });

  it("hashes and verifies cancel keys in constant time", () => {
    const { raw, hash } = generateCancelKey();
    assert.notEqual(raw, hash);
    assert.equal(verifyCancelKey(raw, hash), true);
    assert.equal(verifyCancelKey("wrong-key-value", hash), false);
    assert.equal(verifyCancelKey(raw, null), false);
  });

  it("enforces fixed-window rate limits", () => {
    resetRateLimitBuckets();
    assert.equal(checkRateLimit("test-ip", 2, 60, 1000).allowed, true);
    assert.equal(checkRateLimit("test-ip", 2, 60, 1500).allowed, true);
    const blocked = checkRateLimit("test-ip", 2, 60, 2000);
    assert.equal(blocked.allowed, false);
    assert.equal(checkRateLimit("test-ip", 2, 60, 62000).allowed, true);
  });

  it("sanitizes WhatsApp and map embed URLs safely", () => {
    assert.equal(buildWhatsAppUrl("[Clinic Phone Number]"), null);
    assert.equal(buildWhatsAppUrl("+91 00000 00000"), null);
    assert.equal(buildTelUrl("+91 00000 00000"), null);
    assert.match(
      buildWhatsAppUrl("9876543210") || "",
      /^https:\/\/wa\.me\/919876543210\?text=/
    );
    assert.equal(getSafeMapEmbedUrl("javascript:alert(1)"), null);
    assert.equal(getSafeMapEmbedUrl("https://evil.example/maps"), null);
    assert.ok(
      getSafeMapEmbedUrl("https://www.google.com/maps/embed?pb=123")
    );
  });
});

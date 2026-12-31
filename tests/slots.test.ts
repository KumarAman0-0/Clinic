import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  generateAvailableSlots,
  getIstDateString,
  getIstDayBoundsUtc,
  getIstWeekday,
  isSlotWithinSchedule,
  isValidDateString,
  istDateTimeToUtc,
  summarizeWeeklySchedule,
  type ScheduleWindow,
} from "../lib/slots";

const SAMPLE_SCHEDULE: ScheduleWindow[] = [
  // Monday (1) morning + evening
  { weekday: 1, startTime: "09:30", endTime: "10:30", slotMinutes: 15 },
  { weekday: 1, startTime: "17:00", endTime: "17:30", slotMinutes: 15 },
];

describe("lib/slots IST date and slot generation", () => {
  it("validates calendar dates strictly", () => {
    assert.equal(isValidDateString("2027-01-04"), true);
    assert.equal(isValidDateString("2027-02-29"), false);
    assert.equal(isValidDateString("2028-02-29"), true);
    assert.equal(isValidDateString("2027-13-01"), false);
    assert.equal(isValidDateString("04-01-2027"), false);
  });

  it("converts IST wall-clock time to UTC accurately (UTC+05:30)", () => {
    const dt = istDateTimeToUtc("2027-01-04", "09:30");
    assert.equal(dt.toISOString(), "2027-01-04T04:00:00.000Z");
    assert.equal(getIstDateString(dt), "2027-01-04");
    assert.equal(getIstWeekday("2027-01-04"), 1); // Monday
  });

  it("handles midnight IST boundary accurately across UTC dates", () => {
    const lateUtc = new Date("2027-01-03T19:00:00.000Z"); // 00:30 IST on 2027-01-04
    assert.equal(getIstDateString(lateUtc), "2027-01-04");
    const bounds = getIstDayBoundsUtc("2027-01-04");
    assert.equal(bounds.startUtc.toISOString(), "2027-01-03T18:30:00.000Z");
    assert.equal(bounds.endUtc.toISOString(), "2027-01-04T18:30:00.000Z");
  });

  it("generates multiple daily windows and excludes booked slots", () => {
    const now = istDateTimeToUtc("2027-01-03", "18:00");
    const booked = [istDateTimeToUtc("2027-01-04", "09:45")];

    const slots = generateAvailableSlots({
      dateStr: "2027-01-04",
      schedules: SAMPLE_SCHEDULE,
      isOnLeave: false,
      bookedSlotStartsUtc: booked,
      now,
    });

    assert.deepEqual(
      slots.map((s) => s.labelIst),
      ["09:30 AM", "10:00 AM", "10:15 AM", "05:00 PM", "05:15 PM"]
    );
  });

  it("returns no slots on leave days or closed weekdays", () => {
    const now = istDateTimeToUtc("2027-01-03", "18:00");
    assert.deepEqual(
      generateAvailableSlots({
        dateStr: "2027-01-04",
        schedules: SAMPLE_SCHEDULE,
        isOnLeave: true,
        bookedSlotStartsUtc: [],
        now,
      }),
      []
    );
    assert.deepEqual(
      generateAvailableSlots({
        dateStr: "2027-01-03", // Sunday
        schedules: SAMPLE_SCHEDULE,
        isOnLeave: false,
        bookedSlotStartsUtc: [],
        now,
      }),
      []
    );
  });

  it("filters out past slots and slots within lead-time cutoff on same day", () => {
    const now = istDateTimeToUtc("2027-01-04", "09:35");
    const slots = generateAvailableSlots({
      dateStr: "2027-01-04",
      schedules: SAMPLE_SCHEDULE,
      isOnLeave: false,
      bookedSlotStartsUtc: [],
      now,
      minLeadMinutes: 15,
    });

    // 09:30 and 09:45 are <= 09:50 cutoff, so first available is 10:00 AM
    assert.deepEqual(
      slots.map((s) => s.timeHHMM),
      ["10:00", "10:15", "17:00", "17:15"]
    );
  });

  it("validates exact slot boundaries and rejects arbitrary timestamps", () => {
    assert.equal(
      isSlotWithinSchedule(
        istDateTimeToUtc("2027-01-04", "09:45"),
        SAMPLE_SCHEDULE,
        false
      ),
      true
    );
    assert.equal(
      isSlotWithinSchedule(
        istDateTimeToUtc("2027-01-04", "09:50"),
        SAMPLE_SCHEDULE,
        false
      ),
      false
    );
    assert.equal(
      isSlotWithinSchedule(
        istDateTimeToUtc("2027-01-04", "10:30"),
        SAMPLE_SCHEDULE,
        false
      ),
      false
    );
    assert.equal(
      isSlotWithinSchedule(
        istDateTimeToUtc("2027-01-04", "09:45"),
        SAMPLE_SCHEDULE,
        true
      ),
      false
    );
  });

  it("summarizes weekly schedule cleanly", () => {
    const summary = summarizeWeeklySchedule(SAMPLE_SCHEDULE);
    const monday = summary.find((s) => s.weekday === 1);
    const sunday = summary.find((s) => s.weekday === 0);
    assert.equal(monday?.hours, "09:30 AM – 10:30 AM, 05:00 PM – 05:30 PM");
    assert.equal(sunday?.hours, "Closed");
  });
});

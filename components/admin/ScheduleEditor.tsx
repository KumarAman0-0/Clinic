"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Plus, Trash2 } from "lucide-react";
import { WEEKDAY_NAMES } from "@/lib/slots";

interface DoctorOption {
  id: string;
  name: string;
}

interface ScheduleRow {
  weekday: number;
  startTime: string;
  endTime: string;
  slotMinutes: number;
}

interface LeaveRow {
  date: string;
  reason: string;
}

export function ScheduleEditor() {
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  const [doctorId, setDoctorId] = useState<string>("");
  const [schedules, setSchedules] = useState<ScheduleRow[]>([]);
  const [leaves, setLeaves] = useState<LeaveRow[]>([]);
  const [newLeaveDate, setNewLeaveDate] = useState("");
  const [newLeaveReason, setNewLeaveReason] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  async function loadSchedule(selectedId?: string) {
    setLoading(true);
    setError(null);
    setSavedMessage(null);
    try {
      const qs = selectedId ? `?doctorId=${encodeURIComponent(selectedId)}` : "";
      const res = await fetch(`/api/admin/schedule${qs}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Unable to load schedule.");
      setDoctors(data.doctors || []);
      setDoctorId(data.doctorId || "");
      setSchedules(
        (data.schedules || []).map((s: ScheduleRow) => ({
          weekday: s.weekday,
          startTime: s.startTime,
          endTime: s.endTime,
          slotMinutes: s.slotMinutes,
        }))
      );
      setLeaves(
        (data.leaves || []).map((l: LeaveRow) => ({
          date: l.date,
          reason: l.reason || "",
        }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load schedule.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadSchedule();
  }, []);

  function addShift() {
    setSchedules((prev) => [
      ...prev,
      { weekday: 1, startTime: "09:30", endTime: "13:00", slotMinutes: 15 },
    ]);
  }

  function updateShift(index: number, patch: Partial<ScheduleRow>) {
    setSchedules((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row))
    );
  }

  function removeShift(index: number) {
    setSchedules((prev) => prev.filter((_, idx) => idx !== index));
  }

  function addLeave() {
    if (!newLeaveDate) return;
    setLeaves((prev) => {
      if (prev.some((l) => l.date === newLeaveDate)) return prev;
      return [...prev, { date: newLeaveDate, reason: newLeaveReason.trim() }].sort(
        (a, b) => a.date.localeCompare(b.date)
      );
    });
    setNewLeaveDate("");
    setNewLeaveReason("");
  }

  function removeLeave(date: string) {
    setLeaves((prev) => prev.filter((l) => l.date !== date));
  }

  async function handleSave() {
    if (!doctorId) return;
    setSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      const res = await fetch("/api/admin/schedule", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctorId,
          schedules,
          leaves,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Unable to save schedule.");
        return;
      }
      setSavedMessage("Weekly schedule and leave dates saved.");
    } catch {
      setError("Network error while saving schedule.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-border-subtle bg-surface p-6 text-sm text-ink-muted">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        Loading schedule…
      </div>
    );
  }

  if (!doctorId) {
    return (
      <div className="rounded-xl border border-border-subtle bg-surface p-6 text-sm text-ink-muted">
        No doctor profile found. Seed the database first.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {doctors.length > 1 && (
        <div className="rounded-xl border border-border-subtle bg-surface p-4">
          <label
            htmlFor="scheduleDoctor"
            className="block text-xs font-semibold uppercase tracking-wide text-ink-muted"
          >
            Select Doctor
          </label>
          <select
            id="scheduleDoctor"
            value={doctorId}
            onChange={(e) => void loadSchedule(e.target.value)}
            className="mt-1 rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-ink"
          >
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Weekly schedule windows */}
      <section className="rounded-xl border border-border-subtle bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink">
              Weekly OPD Windows (IST)
            </h2>
            <p className="text-xs text-ink-muted">
              Add separate rows for morning and evening sessions on the same day.
            </p>
          </div>
          <button
            type="button"
            onClick={addShift}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border border-border-subtle bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-surface-soft sm:w-auto"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Shift Window
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {schedules.length === 0 ? (
            <p className="text-sm text-ink-muted">
              No weekly timings configured (clinic appears closed).
            </p>
          ) : (
            schedules.map((row, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 items-end gap-3 rounded-xl border border-border-subtle bg-canvas p-3.5 min-[420px]:grid-cols-2 lg:grid-cols-12"
              >
                <div className="min-[420px]:col-span-2 lg:col-span-3">
                  <label className="block text-xs font-medium text-ink-muted">
                    Weekday
                  </label>
                  <select
                    value={row.weekday}
                    onChange={(e) =>
                      updateShift(idx, { weekday: Number(e.target.value) })
                    }
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-border-subtle bg-surface px-2.5 py-2 text-sm text-ink"
                  >
                    {WEEKDAY_NAMES.map((name, wd) => (
                      <option key={name} value={wd}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:col-span-3">
                  <label className="block text-xs font-medium text-ink-muted">
                    Start (IST)
                  </label>
                  <input
                    type="time"
                    value={row.startTime}
                    onChange={(e) =>
                      updateShift(idx, { startTime: e.target.value })
                    }
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-border-subtle bg-surface px-2.5 py-2 text-sm text-ink"
                  />
                </div>

                <div className="lg:col-span-3">
                  <label className="block text-xs font-medium text-ink-muted">
                    End (IST)
                  </label>
                  <input
                    type="time"
                    value={row.endTime}
                    onChange={(e) =>
                      updateShift(idx, { endTime: e.target.value })
                    }
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-border-subtle bg-surface px-2.5 py-2 text-sm text-ink"
                  />
                </div>

                <div className="lg:col-span-2">
                  <label className="block text-xs font-medium text-ink-muted">
                    Slot (min)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    step={5}
                    value={row.slotMinutes}
                    onChange={(e) =>
                      updateShift(idx, { slotMinutes: Number(e.target.value) })
                    }
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-border-subtle bg-surface px-2.5 py-2 text-sm text-ink"
                  />
                </div>

                <div className="min-[420px]:col-span-2 lg:col-span-1">
                  <button
                    type="button"
                    aria-label="Remove shift"
                    onClick={() => removeShift(idx)}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-3 text-xs font-medium text-danger-ink hover:bg-danger-bg lg:w-11 lg:px-0"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span className="lg:hidden">Remove shift</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Leave dates */}
      <section className="rounded-xl border border-border-subtle bg-surface p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-ink">Leave / Holiday Dates</h2>
        <p className="mt-1 text-xs text-ink-muted">
          Patients cannot book online slots on dates listed here.
        </p>

        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs font-medium text-ink-muted">
              Date
            </label>
            <input
              type="date"
              value={newLeaveDate}
              onChange={(e) => setNewLeaveDate(e.target.value)}
              className="mt-1 rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-ink"
            />
          </div>
          <div className="min-w-[200px] flex-1">
            <label className="block text-xs font-medium text-ink-muted">
              Reason (optional, visible to patients)
            </label>
            <input
              type="text"
              maxLength={120}
              value={newLeaveReason}
              onChange={(e) => setNewLeaveReason(e.target.value)}
              placeholder="e.g., Holiday / Conference"
              className="mt-1 w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-ink"
            />
          </div>
          <button
            type="button"
            onClick={addLeave}
            disabled={!newLeaveDate}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border border-border-subtle bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-soft disabled:opacity-50 sm:w-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Leave
          </button>
        </div>

        <ul className="mt-4 divide-y divide-border-subtle">
          {leaves.length === 0 ? (
            <li className="py-2 text-sm text-ink-muted">
              No leave dates added.
            </li>
          ) : (
            leaves.map((leave) => (
              <li
                key={leave.date}
                className="flex items-center justify-between gap-3 py-2.5 text-sm"
              >
                <div>
                  <span className="tabular-nums font-medium text-ink">
                    {leave.date}
                  </span>
                  {leave.reason && (
                    <span className="ml-2 text-ink-muted">— {leave.reason}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeLeave(leave.date)}
                  className="text-xs font-medium text-danger-ink hover:underline"
                >
                  Remove
                </button>
              </li>
            ))
          )}
        </ul>
      </section>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger-ink"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {savedMessage && (
        <div className="flex items-center gap-2 rounded-lg border border-success-border bg-success-bg px-4 py-3 text-sm text-success-ink">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{savedMessage}</span>
        </div>
      )}

      <div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-ink hover:bg-primary-hover disabled:opacity-60 sm:w-auto"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Save Schedule &amp; Leaves
        </button>
      </div>
    </div>
  );
}

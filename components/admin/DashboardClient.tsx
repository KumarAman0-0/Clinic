"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Loader2,
  Plus,
  RefreshCw,
  UserPlus,
  ArrowRight,
  UserCheck,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getIstDateString } from "@/lib/slots";

interface DoctorOption {
  id: string;
  name: string;
}

interface AppointmentRow {
  id: string;
  doctorId: string;
  doctorName: string;
  patientName: string;
  phone: string;
  slotTimeLabel: string;
  slotDateLabel: string;
  tokenNo: number;
  source: "online" | "walk_in";
  status: "booked" | "arrived" | "done" | "cancelled" | "no-show";
}

interface DashboardClientProps {
  doctors: DoctorOption[];
}

const STATUS_OPTIONS: AppointmentRow["status"][] = [
  "booked",
  "arrived",
  "done",
  "cancelled",
  "no-show",
];

export function DashboardClient({ doctors }: DashboardClientProps) {
  const [dateStr, setDateStr] = useState(getIstDateString(new Date()));
  const [doctorFilter, setDoctorFilter] = useState("");
  const [rows, setRows] = useState<AppointmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [queueBusy, setQueueBusy] = useState(false);

  const [showWalkIn, setShowWalkIn] = useState(false);
  const [walkInDoctorId, setWalkInDoctorId] = useState(doctors[0]?.id || "");
  const [walkInName, setWalkInName] = useState("");
  const [walkInPhone, setWalkInPhone] = useState("");
  const [walkInError, setWalkInError] = useState<string | null>(null);
  const [walkInSubmitting, setWalkInSubmitting] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ date: dateStr });
    if (doctorFilter) params.set("doctorId", doctorFilter);

    fetch(`/api/admin/appointments?${params.toString()}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Failed to load list.");
        return data as { appointments: AppointmentRow[] };
      })
      .then((data) => {
        if (!cancelled) setRows(data.appointments || []);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load list.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [dateStr, doctorFilter, refreshTick]);

  async function patchStatus(
    id: string,
    status: AppointmentRow["status"]
  ): Promise<boolean> {
    const res = await fetch(`/api/admin/appointments/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data?.error || "Could not update status.");
      return false;
    }
    setRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, status } : row))
    );
    return true;
  }

  async function handleStatusChange(
    id: string,
    status: AppointmentRow["status"]
  ) {
    setUpdatingId(id);
    setError(null);
    try {
      await patchStatus(id, status);
    } catch {
      setError("Network error while updating status.");
    } finally {
      setUpdatingId(null);
    }
  }

  // Live queue actions backed by real PATCH /api/admin/appointments/:id
  const sortedRows = [...rows].sort((a, b) => a.tokenNo - b.tokenNo);
  const arrivedQueue = sortedRows.filter((r) => r.status === "arrived");
  const expectedQueue = sortedRows.filter((r) => r.status === "booked");
  const nowServing = arrivedQueue[0] ?? null;
  const waitingAfterCurrent = arrivedQueue.slice(1);
  const nextToCall = waitingAfterCurrent[0] ?? expectedQueue[0] ?? null;

  async function handleCallNext() {
    if (!nowServing && !nextToCall) return;
    setQueueBusy(true);
    setError(null);
    try {
      if (nowServing) {
        const doneOk = await patchStatus(nowServing.id, "done");
        if (!doneOk) return;
      }
      if (nextToCall && nextToCall.status === "booked") {
        await patchStatus(nextToCall.id, "arrived");
      }
    } catch {
      setError("Network error while advancing queue.");
    } finally {
      setQueueBusy(false);
    }
  }

  async function handleWalkInSubmit(e: React.FormEvent) {
    e.preventDefault();
    setWalkInError(null);
    setWalkInSubmitting(true);

    try {
      const res = await fetch("/api/admin/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctorId: walkInDoctorId,
          patientName: walkInName,
          phone: walkInPhone,
          date: dateStr,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setWalkInError(data?.error || "Unable to add walk-in patient.");
        return;
      }
      setWalkInName("");
      setWalkInPhone("");
      setShowWalkIn(false);
      setRefreshTick((n) => n + 1);
    } catch {
      setWalkInError("Network error while saving walk-in.");
    } finally {
      setWalkInSubmitting(false);
    }
  }

  const counts = {
    total: rows.length,
    booked: expectedQueue.length,
    arrived: arrivedQueue.length,
    done: rows.filter((r) => r.status === "done").length,
    cancelled: rows.filter((r) => r.status === "cancelled").length,
    noShow: rows.filter((r) => r.status === "no-show").length,
  };

  return (
    <div className="space-y-6">
      {/* Live Queue Control Board (inspired by clinic queue UX, backed by real DB status API) */}
      <section
        aria-label="Live clinic token queue"
        className="grid gap-4 rounded-[20px] bg-forest-dark p-5 text-canvas sm:p-6 lg:grid-cols-12"
      >
        <div className="flex flex-col justify-between gap-4 rounded-[16px] bg-primary p-5 lg:col-span-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-canvas/75">
              Now Serving
            </p>
            {nowServing ? (
              <>
                <p className="font-display tabular-nums mt-1 text-5xl leading-none">
                  #{nowServing.tokenNo}
                </p>
                <p className="mt-2 text-base font-medium">
                  {nowServing.patientName}
                </p>
                <p className="text-xs text-canvas/80">
                  {nowServing.slotTimeLabel} IST
                </p>
              </>
            ) : (
              <p className="font-display mt-2 text-2xl text-canvas/90">
                Desk idle
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={queueBusy || (!nowServing && !nextToCall)}
            onClick={() => void handleCallNext()}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-gold-ink transition-all hover:brightness-105 disabled:opacity-50"
          >
            {queueBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            )}
            {nowServing
              ? nextToCall
                ? `Done & call #${nextToCall.tokenNo}`
                : `Mark #${nowServing.tokenNo} done`
              : nextToCall
              ? `Call #${nextToCall.tokenNo}`
              : "No active tokens"}
          </button>
        </div>

        <div className="rounded-[16px] bg-canvas/10 p-4 lg:col-span-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-canvas/75">
            Waiting at Clinic ({waitingAfterCurrent.length})
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            {waitingAfterCurrent.length === 0 ? (
              <li className="text-xs text-canvas/65">
                Nobody else marked arrived yet.
              </li>
            ) : (
              waitingAfterCurrent.slice(0, 5).map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-canvas/10 px-3 py-2"
                >
                  <span>
                    <strong className="tabular-nums mr-2 text-gold">
                      #{item.tokenNo}
                    </strong>
                    {item.patientName}
                  </span>
                  <span className="tabular-nums text-xs text-canvas/70">
                    {item.slotTimeLabel}
                  </span>
                </li>
              ))
            )}
          </ul>
        </div>

        <div className="rounded-[16px] bg-canvas/10 p-4 lg:col-span-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-canvas/75">
            Expected Later ({expectedQueue.length})
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            {expectedQueue.length === 0 ? (
              <li className="text-xs text-canvas/65">
                No remaining booked tokens.
              </li>
            ) : (
              expectedQueue.slice(0, 5).map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-canvas/10 px-3 py-2"
                >
                  <span className="truncate">
                    <strong className="tabular-nums mr-2 text-gold">
                      #{item.tokenNo}
                    </strong>
                    {item.patientName}
                  </span>
                  <button
                    type="button"
                    disabled={updatingId === item.id}
                    onClick={() => void handleStatusChange(item.id, "arrived")}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-canvas px-3 py-1 text-xs font-semibold text-ink hover:bg-gold hover:text-gold-ink disabled:opacity-50"
                  >
                    <UserCheck className="h-3 w-3" aria-hidden="true" />
                    Arrived
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      </section>

      {/* Toolbar */}
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-[18px] border border-border-subtle bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label
              htmlFor="dashboardDate"
              className="block text-xs font-semibold uppercase tracking-wide text-ink-muted"
            >
              Date (IST)
            </label>
            <input
              id="dashboardDate"
              type="date"
              value={dateStr}
              onChange={(e) => setDateStr(e.target.value)}
              className="mt-1 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-ink"
            />
          </div>

          {doctors.length > 1 && (
            <div>
              <label
                htmlFor="doctorFilter"
                className="block text-xs font-semibold uppercase tracking-wide text-ink-muted"
              >
                Doctor
              </label>
              <select
                id="doctorFilter"
                value={doctorFilter}
                onChange={(e) => setDoctorFilter(e.target.value)}
                className="mt-1 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-ink"
              >
                <option value="">All Doctors</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={() => setRefreshTick((n) => n + 1)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border-subtle px-4 py-2 text-sm font-medium text-ink hover:bg-surface-soft"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowWalkIn((prev) => !prev)}
          disabled={doctors.length === 0}
          className="inline-flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-ink hover:bg-primary-hover disabled:opacity-60 sm:w-auto"
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          Add walk-in
        </button>
      </div>

      {/* Status summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Total", value: counts.total },
          { label: "Booked", value: counts.booked },
          { label: "Arrived", value: counts.arrived },
          { label: "Done", value: counts.done },
          { label: "Cancelled", value: counts.cancelled },
          { label: "No-show", value: counts.noShow },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-[14px] border border-border-subtle bg-surface px-4 py-3"
          >
            <p className="text-xs font-medium text-ink-muted">{stat.label}</p>
            <p className="font-display tabular-nums mt-0.5 text-2xl text-ink">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Walk-in panel */}
      {showWalkIn && (
        <form
          onSubmit={handleWalkInSubmit}
          className="rounded-[18px] border border-primary/35 bg-surface-sand/65 p-5"
        >
          <h2 className="font-display flex items-center gap-2 text-xl text-ink">
            <Plus className="h-4 w-4 text-primary" aria-hidden="true" />
            Register walk-in patient ({dateStr})
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-ink">
                Doctor
              </label>
              <select
                value={walkInDoctorId}
                onChange={(e) => setWalkInDoctorId(e.target.value)}
                className="mt-1 block w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-ink"
              >
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink">
                Patient name
              </label>
              <input
                type="text"
                required
                value={walkInName}
                onChange={(e) => setWalkInName(e.target.value)}
                placeholder="Full name"
                className="mt-1 block w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-ink"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink">
                Mobile number
              </label>
              <input
                type="tel"
                required
                value={walkInPhone}
                onChange={(e) => setWalkInPhone(e.target.value)}
                placeholder="10-digit mobile"
                className="mt-1 block w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-ink"
              />
            </div>
          </div>

          {walkInError && (
            <p className="mt-3 text-xs font-medium text-danger-ink">
              {walkInError}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={walkInSubmitting}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-ink hover:bg-primary-hover disabled:opacity-60"
            >
              {walkInSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Save walk-in token
            </button>
            <button
              type="button"
              onClick={() => setShowWalkIn(false)}
              className="rounded-full border border-border-subtle bg-surface px-5 py-2 text-sm font-medium text-ink"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[14px] border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger-ink"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Appointments list: stacked cards on phones, scannable table on md+ */}
      <div className="overflow-hidden rounded-[18px] border border-border-subtle bg-surface">
        {loading ? (
          <div className="flex items-center gap-2 p-6 text-sm text-ink-muted">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Loading appointments…
          </div>
        ) : rows.length === 0 ? (
          <p className="p-6 text-sm text-ink-muted">
            No appointments scheduled for {dateStr}.
          </p>
        ) : (
          <>
            {/* Mobile token cards */}
            <ul className="divide-y divide-border-subtle md:hidden">
              {rows.map((row) => (
                <li key={row.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="flex flex-wrap items-center gap-2">
                        <span className="font-display tabular-nums text-xl text-primary">
                          #{row.tokenNo}
                        </span>
                        <span className="tabular-nums text-sm font-medium text-ink">
                          {row.slotTimeLabel} IST
                        </span>
                      </p>
                      <p className="mt-0.5 text-base font-semibold text-ink">
                        {row.patientName}
                      </p>
                      {doctors.length > 1 && (
                        <p className="text-xs text-ink-muted">{row.doctorName}</p>
                      )}
                    </div>
                    <StatusBadge status={row.status} />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                    <a
                      href={`tel:${row.phone}`}
                      className="tabular-nums font-semibold text-primary underline underline-offset-2"
                    >
                      {row.phone}
                    </a>
                    <span>{row.source === "walk_in" ? "Walk-in" : "Online"}</span>
                  </div>

                  <select
                    aria-label={`Change status for token ${row.tokenNo}`}
                    value={row.status}
                    disabled={updatingId === row.id}
                    onChange={(e) =>
                      handleStatusChange(
                        row.id,
                        e.target.value as AppointmentRow["status"]
                      )
                    }
                    className="block min-h-[46px] w-full rounded-xl border border-border-subtle bg-canvas px-3 text-sm font-medium text-ink disabled:opacity-50"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        Status: {opt}
                      </option>
                    ))}
                  </select>
                </li>
              ))}
            </ul>

            {/* Tablet & desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border-subtle bg-surface-soft text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  <tr>
                    <th className="px-4 py-3">Token</th>
                    <th className="px-4 py-3">Time (IST)</th>
                    <th className="px-4 py-3">Patient</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Update Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {rows.map((row) => (
                    <tr key={row.id} className="align-middle">
                      <td className="tabular-nums px-4 py-3 font-bold text-primary">
                        #{row.tokenNo}
                      </td>
                      <td className="tabular-nums whitespace-nowrap px-4 py-3 text-ink">
                        {row.slotTimeLabel}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-ink">
                          {row.patientName}
                        </span>
                        {doctors.length > 1 && (
                          <span className="block text-xs text-ink-muted">
                            {row.doctorName}
                          </span>
                        )}
                      </td>
                      <td className="tabular-nums whitespace-nowrap px-4 py-3 text-ink-muted">
                        {row.phone}
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-muted">
                        {row.source === "walk_in" ? "Walk-in" : "Online"}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Change status for token ${row.tokenNo}`}
                          value={row.status}
                          disabled={updatingId === row.id}
                          onChange={(e) =>
                            handleStatusChange(
                              row.id,
                              e.target.value as AppointmentRow["status"]
                            )
                          }
                          className="min-h-[40px] rounded-lg border border-border-subtle bg-surface px-2.5 py-1.5 text-xs font-medium text-ink disabled:opacity-50"
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

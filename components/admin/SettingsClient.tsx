"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Plus, Trash2 } from "lucide-react";
import { formatIstDateTime } from "@/lib/slots";

type TabKey = "clinic" | "doctor" | "services" | "staff" | "audit";

interface ClinicSettingsForm {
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
}

interface DoctorRecord {
  id: string;
  name: string;
  qualification: string;
  speciality: string;
  council: string;
  regNumber: string;
  fee: number | null;
  bio: string | null;
}

interface ServiceRecord {
  id: string;
  name: string;
  description: string | null;
  fee: number | null;
  active: boolean;
  sortOrder: number;
}

interface StaffRecord {
  id: string;
  name: string;
  email: string;
  role: "admin" | "receptionist";
  active: boolean;
}

interface AuditRecord {
  id: string;
  action: string;
  entityType: string;
  recordId: string | null;
  actorName: string;
  actorRole: string | null;
  createdAt: string;
  metadata: unknown;
}

export function SettingsClient({ currentUserId }: { currentUserId: string }) {
  const [tab, setTab] = useState<TabKey>("clinic");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [settings, setSettings] = useState<ClinicSettingsForm>({
    name: "",
    address: "",
    phone: "",
    whatsapp: "",
    email: "",
    cmoRegNumber: "",
    mapUrl: "",
    timingsSummary: "",
    privacyRetentionPeriod: "",
    grievanceContact: "",
  });

  const [doctors, setDoctors] = useState<DoctorRecord[]>([]);
  const [services, setServices] = useState<ServiceRecord[]>([]);
  const [newService, setNewService] = useState({
    name: "",
    description: "",
    fee: "",
  });

  const [staff, setStaff] = useState<StaffRecord[]>([]);
  const [newStaff, setNewStaff] = useState({
    name: "",
    email: "",
    password: "",
    role: "receptionist" as "admin" | "receptionist",
  });

  const [logs, setLogs] = useState<AuditRecord[]>([]);

  async function loadAll() {
    setError(null);
    try {
      const [sRes, dRes, svRes, stRes, aRes] = await Promise.all([
        fetch("/api/admin/settings"),
        fetch("/api/admin/doctors"),
        fetch("/api/admin/services"),
        fetch("/api/admin/staff"),
        fetch("/api/admin/audit-logs"),
      ]);
      if (sRes.ok) {
        const d = await sRes.json();
        setSettings({
          name: d.settings.name || "",
          address: d.settings.address || "",
          phone: d.settings.phone || "",
          whatsapp: d.settings.whatsapp || "",
          email: d.settings.email || "",
          cmoRegNumber: d.settings.cmoRegNumber || "",
          mapUrl: d.settings.mapUrl || "",
          timingsSummary: d.settings.timingsSummary || "",
          privacyRetentionPeriod: d.settings.privacyRetentionPeriod || "",
          grievanceContact: d.settings.grievanceContact || "",
        });
      }
      if (dRes.ok) {
        const d = await dRes.json();
        setDoctors(d.doctors || []);
      }
      if (svRes.ok) {
        const d = await svRes.json();
        setServices(d.services || []);
      }
      if (stRes.ok) {
        const d = await stRes.json();
        setStaff(d.staff || []);
      }
      if (aRes.ok) {
        const d = await aRes.json();
        setLogs(d.logs || []);
      }
    } catch {
      setError("Failed to load settings data.");
    }
  }

  useEffect(() => {
    void loadAll();
  }, []);

  async function saveClinicSettings(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Could not save clinic settings.");
        return;
      }
      setMessage("Clinic settings saved.");
    } catch {
      setError("Network error while saving settings.");
    } finally {
      setBusy(false);
    }
  }

  async function saveDoctor(doctor: DoctorRecord) {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/doctors", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(doctor),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Could not update doctor profile.");
        return;
      }
      setMessage("Doctor profile saved.");
    } catch {
      setError("Network error while saving doctor.");
    } finally {
      setBusy(false);
    }
  }

  async function addService(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const feeVal = newService.fee.trim() ? Number(newService.fee) : null;
      const res = await fetch("/api/admin/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newService.name,
          description: newService.description || null,
          fee: Number.isFinite(feeVal) ? feeVal : null,
          active: true,
          sortOrder: services.length + 1,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Unable to add service.");
        return;
      }
      setServices((prev) => [...prev, data.service]);
      setNewService({ name: "", description: "", fee: "" });
      setMessage("Service added.");
    } catch {
      setError("Network error while adding service.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleServiceActive(svc: ServiceRecord) {
    setError(null);
    const res = await fetch("/api/admin/services", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...svc, active: !svc.active }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data?.error || "Could not update service.");
      return;
    }
    setServices((prev) =>
      prev.map((item) => (item.id === svc.id ? data.service : item))
    );
  }

  async function deleteService(id: string) {
    setError(null);
    const res = await fetch(`/api/admin/services?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      setError("Could not delete service.");
      return;
    }
    setServices((prev) => prev.filter((item) => item.id !== id));
    setMessage("Service deleted.");
  }

  async function createStaffAccount(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newStaff),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Unable to create staff account.");
        return;
      }
      setStaff((prev) => [...prev, data.user]);
      setNewStaff({ name: "", email: "", password: "", role: "receptionist" });
      setMessage("Staff account created.");
    } catch {
      setError("Network error while creating staff account.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleStaffActive(member: StaffRecord) {
    setError(null);
    const res = await fetch("/api/admin/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: member.id, active: !member.active }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data?.error || "Unable to update staff account.");
      return;
    }
    setStaff((prev) =>
      prev.map((item) => (item.id === member.id ? data.user : item))
    );
  }

  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: "clinic", label: "Clinic Details" },
    { key: "doctor", label: "Doctor Profile" },
    { key: "services", label: "Services & Fees" },
    { key: "staff", label: "Staff Accounts" },
    { key: "audit", label: "Audit Log" },
  ];

  return (
    <div className="space-y-6">
      <div className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto border-b border-border-subtle pb-3 snap-x">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => {
              setTab(t.key);
              setMessage(null);
              setError(null);
            }}
            className={`min-h-[44px] shrink-0 snap-start whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium ${
              tab === t.key
                ? "bg-primary text-primary-ink"
                : "bg-surface text-ink-muted hover:bg-surface-soft hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger-ink"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {message && (
        <div className="flex items-center gap-2 rounded-lg border border-success-border bg-success-bg px-4 py-3 text-sm text-success-ink">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{message}</span>
        </div>
      )}

      {tab === "clinic" && (
        <form
          onSubmit={saveClinicSettings}
          className="grid gap-4 rounded-xl border border-border-subtle bg-surface p-6 sm:grid-cols-2"
        >
          {(
            [
              ["name", "Clinic Name", false],
              ["cmoRegNumber", "CMO Registration Number", false],
              ["phone", "Phone Number", false],
              ["whatsapp", "WhatsApp Number (digits / 10-digit Indian)", false],
              ["email", "Clinic Email", false],
              ["timingsSummary", "Short Timings Summary", false],
              ["address", "Full Address (with City, UP & PIN)", true],
              ["mapUrl", "Google Maps Embed URL (https://...)", true],
              ["privacyRetentionPeriod", "DPDP Data Retention Period", true],
              ["grievanceContact", "Privacy / Grievance Contact", true],
            ] as Array<[keyof ClinicSettingsForm, string, boolean]>
          ).map(([key, label, full]) => (
            <div key={key} className={full ? "sm:col-span-2" : ""}>
              <label className="block text-xs font-semibold text-ink">
                {label}
              </label>
              <input
                type="text"
                value={settings[key]}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, [key]: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-ink"
              />
            </div>
          ))}

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-ink hover:bg-primary-hover disabled:opacity-60 sm:w-auto"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Clinic Details
            </button>
          </div>
        </form>
      )}

      {tab === "doctor" && (
        <div className="space-y-6">
          {doctors.map((doctor, idx) => (
            <div
              key={doctor.id}
              className="grid gap-4 rounded-xl border border-border-subtle bg-surface p-6 sm:grid-cols-2"
            >
              <div>
                <label className="block text-xs font-semibold text-ink">
                  Doctor Name
                </label>
                <input
                  type="text"
                  value={doctor.name}
                  onChange={(e) =>
                    setDoctors((prev) =>
                      prev.map((d, i) =>
                        i === idx ? { ...d, name: e.target.value } : d
                      )
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-border-subtle px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink">
                  Qualification
                </label>
                <input
                  type="text"
                  value={doctor.qualification}
                  onChange={(e) =>
                    setDoctors((prev) =>
                      prev.map((d, i) =>
                        i === idx ? { ...d, qualification: e.target.value } : d
                      )
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-border-subtle px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink">
                  Speciality
                </label>
                <input
                  type="text"
                  value={doctor.speciality}
                  onChange={(e) =>
                    setDoctors((prev) =>
                      prev.map((d, i) =>
                        i === idx ? { ...d, speciality: e.target.value } : d
                      )
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-border-subtle px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink">
                  Medical Council
                </label>
                <input
                  type="text"
                  value={doctor.council}
                  onChange={(e) =>
                    setDoctors((prev) =>
                      prev.map((d, i) =>
                        i === idx ? { ...d, council: e.target.value } : d
                      )
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-border-subtle px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink">
                  Registration Number
                </label>
                <input
                  type="text"
                  value={doctor.regNumber}
                  onChange={(e) =>
                    setDoctors((prev) =>
                      prev.map((d, i) =>
                        i === idx ? { ...d, regNumber: e.target.value } : d
                      )
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-border-subtle px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink">
                  Consultation Fee (INR, optional)
                </label>
                <input
                  type="number"
                  min={0}
                  value={doctor.fee ?? ""}
                  onChange={(e) =>
                    setDoctors((prev) =>
                      prev.map((d, i) =>
                        i === idx
                          ? {
                              ...d,
                              fee: e.target.value ? Number(e.target.value) : null,
                            }
                          : d
                      )
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-border-subtle px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-ink">
                  Short Profile Note (factual only, no claims/offers)
                </label>
                <textarea
                  rows={3}
                  value={doctor.bio || ""}
                  onChange={(e) =>
                    setDoctors((prev) =>
                      prev.map((d, i) =>
                        i === idx ? { ...d, bio: e.target.value } : d
                      )
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-border-subtle px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void saveDoctor(doctor)}
                  className="min-h-[48px] w-full rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-ink hover:bg-primary-hover disabled:opacity-60 sm:w-auto"
                >
                  Save Doctor Profile
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "services" && (
        <div className="space-y-6">
          <form
            onSubmit={addService}
            className="grid gap-3 rounded-xl border border-border-subtle bg-surface p-5 sm:grid-cols-12"
          >
            <div className="sm:col-span-4">
              <label className="block text-xs font-semibold text-ink">
                Service Name
              </label>
              <input
                type="text"
                required
                value={newService.name}
                onChange={(e) =>
                  setNewService((p) => ({ ...p, name: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-border-subtle px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block text-xs font-semibold text-ink">
                Description
              </label>
              <input
                type="text"
                value={newService.description}
                onChange={(e) =>
                  setNewService((p) => ({ ...p, description: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-border-subtle px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-ink">
                Fee (INR)
              </label>
              <input
                type="number"
                min={0}
                value={newService.fee}
                onChange={(e) =>
                  setNewService((p) => ({ ...p, fee: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-border-subtle px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-end sm:col-span-2">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-1 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-ink hover:bg-primary-hover"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add
              </button>
            </div>
          </form>

          <div className="overflow-hidden rounded-xl border border-border-subtle bg-surface">
            <ul className="divide-y divide-border-subtle">
              {services.map((svc) => (
                <li
                  key={svc.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm"
                >
                  <div>
                    <p className="font-semibold text-ink">
                      {svc.name}{" "}
                      {!svc.active && (
                        <span className="ml-1 text-xs font-normal text-ink-muted">
                          (Hidden)
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {svc.description || "—"} ·{" "}
                      {svc.fee !== null ? `₹${svc.fee}` : "Fee TBD"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void toggleServiceActive(svc)}
                      className="min-h-[44px] rounded-full border border-border-subtle px-4 py-1.5 text-xs font-medium text-ink hover:bg-surface-soft"
                    >
                      {svc.active ? "Hide" : "Show"}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${svc.name}`}
                      onClick={() => void deleteService(svc.id)}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-border-subtle p-2 text-danger-ink hover:bg-danger-bg"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {tab === "staff" && (
        <div className="space-y-6">
          <form
            onSubmit={createStaffAccount}
            className="grid gap-3 rounded-xl border border-border-subtle bg-surface p-5 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div>
              <label className="block text-xs font-semibold text-ink">Name</label>
              <input
                type="text"
                required
                value={newStaff.name}
                onChange={(e) =>
                  setNewStaff((p) => ({ ...p, name: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-border-subtle px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink">
                Email
              </label>
              <input
                type="email"
                required
                value={newStaff.email}
                onChange={(e) =>
                  setNewStaff((p) => ({ ...p, email: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-border-subtle px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink">
                Password (min 10 chars)
              </label>
              <input
                type="password"
                required
                minLength={10}
                value={newStaff.password}
                onChange={(e) =>
                  setNewStaff((p) => ({ ...p, password: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-border-subtle px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label className="block text-xs font-semibold text-ink">
                  Role
                </label>
                <select
                  value={newStaff.role}
                  onChange={(e) =>
                    setNewStaff((p) => ({
                      ...p,
                      role: e.target.value as "admin" | "receptionist",
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-border-subtle px-2.5 py-2 text-sm"
                >
                  <option value="receptionist">receptionist</option>
                  <option value="admin">admin</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[44px] shrink-0 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-ink hover:bg-primary-hover"
              >
                Add
              </button>
            </div>
          </form>

          <div className="overflow-hidden rounded-xl border border-border-subtle bg-surface">
            <ul className="divide-y divide-border-subtle">
              {staff.map((member) => (
                <li
                  key={member.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm"
                >
                  <div>
                    <p className="font-semibold text-ink">
                      {member.name}{" "}
                      <span className="ml-1 rounded bg-surface-soft px-2 py-0.5 text-xs font-medium uppercase text-primary">
                        {member.role}
                      </span>
                      {!member.active && (
                        <span className="ml-1 text-xs text-danger-ink">
                          (Disabled)
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-ink-muted">{member.email}</p>
                  </div>
                  {member.id !== currentUserId && (
                    <button
                      type="button"
                      onClick={() => void toggleStaffActive(member)}
                      className="min-h-[44px] rounded-full border border-border-subtle px-4 py-1.5 text-xs font-medium text-ink hover:bg-surface-soft"
                    >
                      {member.active ? "Disable" : "Re-enable"}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {tab === "audit" && (
        <div className="overflow-hidden rounded-[18px] border border-border-subtle bg-surface">
          {logs.length === 0 ? (
            <p className="p-6 text-sm text-ink-muted">No audit events yet.</p>
          ) : (
            <>
              <ul className="divide-y divide-border-subtle md:hidden">
                {logs.map((log) => (
                  <li key={log.id} className="space-y-1 p-4 text-xs">
                    <p className="font-semibold text-primary">{log.action}</p>
                    <p className="text-ink">
                      {log.actorName} {log.actorRole ? `(${log.actorRole})` : ""}
                    </p>
                    <p className="break-all text-ink-muted">
                      {log.entityType}
                      {log.recordId ? `: ${log.recordId}` : ""}
                    </p>
                    <p className="tabular-nums text-ink-muted">
                      {formatIstDateTime(new Date(log.createdAt))}
                    </p>
                  </li>
                ))}
              </ul>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border-subtle bg-surface-soft font-semibold uppercase tracking-wide text-ink-muted">
                    <tr>
                      <th className="px-4 py-3">Time (IST)</th>
                      <th className="px-4 py-3">Actor</th>
                      <th className="px-4 py-3">Action</th>
                      <th className="px-4 py-3">Entity / Record</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {logs.map((log) => (
                      <tr key={log.id}>
                        <td className="tabular-nums whitespace-nowrap px-4 py-3 text-ink-muted">
                          {formatIstDateTime(new Date(log.createdAt))}
                        </td>
                        <td className="px-4 py-3 text-ink">
                          {log.actorName}{" "}
                          {log.actorRole ? `(${log.actorRole})` : ""}
                        </td>
                        <td className="px-4 py-3 font-medium text-primary">
                          {log.action}
                        </td>
                        <td className="break-all px-4 py-3 text-ink-muted">
                          {log.entityType}
                          {log.recordId ? `: ${log.recordId}` : ""}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

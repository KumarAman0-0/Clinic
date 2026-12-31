interface StatusBadgeProps {
  status: string;
}

const STYLES: Record<string, string> = {
  booked: "bg-surface-soft text-primary border-border-subtle",
  arrived: "bg-emergency-bg text-emergency-ink border-emergency-border",
  done: "bg-success-bg text-success-ink border-success-border",
  cancelled: "bg-danger-bg text-danger-ink border-danger-border",
  "no-show": "bg-slate-100 text-slate-700 border-slate-300",
  no_show: "bg-slate-100 text-slate-700 border-slate-300",
};

const LABELS: Record<string, string> = {
  booked: "Booked",
  arrived: "Arrived",
  done: "Done",
  cancelled: "Cancelled",
  "no-show": "No-show",
  no_show: "No-show",
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const cls = STYLES[status] || STYLES.booked;
  const label = LABELS[status] || status;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}
    >
      {label}
    </span>
  );
}

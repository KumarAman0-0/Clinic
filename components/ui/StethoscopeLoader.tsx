interface StethoscopeLoaderProps {
  size?: number;
  label?: string;
}

export function StethoscopeLoader({
  size = 96,
  label = "Loading…",
}: StethoscopeLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-4 text-primary"
    >
      <div className="relative flex items-center justify-center">
        {/* Soft expanding heartbeat ring behind the chestpiece */}
        <svg
          width={size}
          height={size}
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
          className="overflow-visible"
        >
          {/* Pulse ring centered on chestpiece (59, 34) */}
          <circle
            cx="59"
            cy="34"
            r="9"
            stroke="#e9b949"
            strokeWidth="2.4"
            className="steth-pulse-ring"
          />

          {/* Eartips */}
          <path
            d="M12 13h7M37 13h7"
            stroke="currentColor"
            strokeWidth="4.2"
            strokeLinecap="round"
            pathLength="1"
            className="steth-draw-line"
          />

          {/* Binaurals (U-curve) */}
          <path
            d="M15.5 13v15a12.5 12.5 0 0 0 25 0V13"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength="1"
            className="steth-draw-line"
          />

          {/* Flexible tubing sweeping down and up to chestpiece */}
          <path
            d="M28 40.5v13a15.5 15.5 0 0 0 31 0V42"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength="1"
            className="steth-draw-line steth-draw-delay"
          />

          {/* Chestpiece / diaphragm */}
          <circle
            cx="59"
            cy="34"
            r="8"
            fill="#f7f2e7"
            stroke="currentColor"
            strokeWidth="3.6"
            className="steth-head-pulse"
          />
          <circle cx="59" cy="34" r="2.6" fill="#1f5a41" />
        </svg>
      </div>

      {/* Subtle ECG line wave */}
      <svg
        width="120"
        height="24"
        viewBox="0 0 120 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M2 13h28l6-5 6 10 8-15 8 18 6-8h54"
          stroke="#1f5a41"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity="0.2"
        />
        <path
          d="M2 13h28l6-5 6 10 8-15 8 18 6-8h54"
          stroke="#1f5a41"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength="1"
          className="steth-ecg-wave"
        />
      </svg>

      {label && (
        <p className="text-sm font-medium tracking-wide text-ink-muted">
          {label}
        </p>
      )}
    </div>
  );
}

import { useId } from "react";

interface SavingsRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
}

/**
 * Pure-SVG circular savings telemetry gauge with an emerald-to-sky gradient stroke.
 */
export function SavingsRing({
  percent,
  size = 124,
  strokeWidth = 11,
  label = "Qənaət",
  sublabel,
}: SavingsRingProps) {
  const gradientId = useId();
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));

  const center = size / 2;
  const radius = center - strokeWidth / 2 - 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0 select-none"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="55%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
        </defs>

        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={strokeWidth}
        />

        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
        <span className="font-display text-xl font-extrabold font-mono tabular-nums-mono text-[var(--foreground)] leading-none">
          {clamped.toFixed(1)}%
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)] mt-1">
          {label}
        </span>
        {sublabel && (
          <span className="text-[10px] text-[var(--accent)] font-medium">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
}

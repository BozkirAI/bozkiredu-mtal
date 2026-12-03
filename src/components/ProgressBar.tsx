import { motion } from "motion/react";

interface ProgressBarProps {
  percent: number;
  label?: string;
  height?: "sm" | "md";
  inverted?: boolean;
}

export function ProgressBar({
  percent,
  label,
  height = "sm",
  inverted = false,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const hClass = height === "md" ? "h-2.5" : "h-1.5";

  return (
    <div
      className={`w-full overflow-hidden rounded-full ${hClass}`}
      style={{
        backgroundColor: inverted
          ? "color-mix(in srgb, var(--inv-ink) 20%, transparent)"
          : "var(--surface-elevated)",
        border: inverted
          ? "1px solid color-mix(in srgb, var(--inv-ink) 35%, transparent)"
          : "1px solid var(--border-hairline)",
      }}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? `İlerleme yüzde ${clamped}`}
    >
      <motion.div
        className="h-full w-full origin-left rounded-full"
        style={{
          backgroundColor: inverted ? "var(--inv-ink)" : "var(--ink-primary)",
        }}
        initial={false}
        animate={{ scaleX: clamped / 100 }}
        transition={{ type: "spring", duration: 0.4, bounce: 0 }}
      />
    </div>
  );
}

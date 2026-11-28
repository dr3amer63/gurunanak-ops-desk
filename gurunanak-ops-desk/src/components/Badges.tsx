import type { ResultFlag } from "@/lib/types";

export function StatusPill({
  tone,
  children,
}: {
  tone: "neutral" | "ok" | "warn" | "danger" | "info";
  children: React.ReactNode;
}) {
  const styles = {
    neutral: "bg-[var(--paper-2)] text-[var(--muted)]",
    ok: "bg-[#e4f5eb] text-[var(--ok)]",
    warn: "bg-[#fff1df] text-[#8a5200]",
    danger: "bg-[#fde8e5] text-[var(--coral)]",
    info: "bg-[var(--mint)] text-[var(--teal-deep)]",
  };
  return <span className={`pill ${styles[tone]}`}>{children}</span>;
}

export function FlagBadge({
  flag,
  label,
}: {
  flag: ResultFlag;
  label: string;
}) {
  const tone =
    flag === "on_track" ? "ok" : flag === "delayed" ? "warn" : "danger";
  return (
    <StatusPill tone={tone}>
      {flag !== "on_track" && (
        <span className="flag-dot h-1.5 w-1.5 rounded-full bg-current" />
      )}
      {label}
    </StatusPill>
  );
}

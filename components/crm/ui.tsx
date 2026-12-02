import Link from "next/link";
import { statusTone, statusLabel, toneClass } from "@/lib/status";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export function StatCard({
  label,
  value,
  icon: Icon,
  tone,
  href,
  trend,
}: {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  tone?: "green" | "red" | "amber" | "cyan";
  href?: string;
  trend?: "up" | "down";
}) {
  const toneColor = tone
    ? { green: "var(--crm-green)", red: "var(--crm-red)", amber: "var(--crm-amber)", cyan: "var(--crm-cyan)" }[tone]
    : "var(--crm-text-dim)";
  const trendColor = trend === "up" ? "var(--crm-green)" : "var(--crm-red)";
  const TrendIcon = trend === "up" ? ArrowUpRight : ArrowDownRight;

  const content = (
    <div
      className="crm-stat-tile p-4 flex items-center gap-3.5 h-full hover:border-[var(--crm-border-strong)] transition-colors"
      style={{ "--crm-stat-accent": tone ? toneColor : undefined } as React.CSSProperties}
    >
      {Icon && (
        <div
          className="h-9 w-9 rounded-lg flex items-center justify-center shrink-0"
          style={{
            background: tone ? `color-mix(in srgb, ${toneColor} 14%, transparent)` : "var(--crm-panel)",
            boxShadow: tone ? `0 0 14px color-mix(in srgb, ${toneColor} 30%, transparent)` : "none",
          }}
        >
          <Icon size={16} style={{ color: toneColor }} />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="text-2xl font-bold crm-heading leading-tight" style={{ color: toneColor }}>
            {value}
          </p>
          {trend && <TrendIcon size={16} className="crm-pulse" style={{ color: trendColor }} />}
        </div>
        <p className="crm-label truncate">{label}</p>
      </div>
    </div>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}

export function Panel({
  title,
  action,
  children,
  className = "",
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`crm-panel flex flex-col ${className}`}>
      <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: "var(--crm-border)" }}>
        <h2 className="crm-label" style={{ color: "var(--crm-cyan)", fontSize: "0.75rem" }}>
          {title}
        </h2>
        {action}
      </div>
      <div className="p-4 flex-1">{children}</div>
    </div>
  );
}

export function Badge({ status }: { status: string | null | undefined }) {
  const tone = statusTone(status);
  return <span className={`crm-badge ${toneClass[tone]}`}>{statusLabel(status)}</span>;
}

export function EmptyState({ message }: { message: string }) {
  return (
    <p className="text-sm text-center py-8" style={{ color: "var(--crm-text-faint)" }}>
      {message}
    </p>
  );
}

export function PriorityDot({ priority }: { priority: string }) {
  const color =
    priority === "URGENT"
      ? "var(--crm-red)"
      : priority === "HIGH"
      ? "var(--crm-amber)"
      : priority === "MEDIUM"
      ? "var(--crm-cyan)"
      : "var(--crm-text-faint)";
  return <span className="inline-block h-1.5 w-1.5 rounded-full shrink-0" style={{ background: color }} title={priority} />;
}

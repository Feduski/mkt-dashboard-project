import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { PaceStatus } from "@/lib/data/queries";
import type { Health, ReportStatus } from "@/lib/types";
import { signedPct } from "@/lib/format";

export function PageHeader({ title, description, children }: { title: string; description?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  sub,
  delta,
  deltaGoodWhenUp = true,
  href,
  children,
}: {
  label: string;
  value: string;
  sub?: React.ReactNode;
  delta?: number;
  deltaGoodWhenUp?: boolean;
  href?: string;
  children?: React.ReactNode;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
        {label}
        {href && <ChevronRight className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100" />}
      </div>
      <div className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{value}</div>
      {children}
      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        {delta !== undefined && Number.isFinite(delta) && <Delta value={delta} goodWhenUp={deltaGoodWhenUp} />}
        {sub}
      </div>
    </>
  );
  const cls = "group block rounded-xl border bg-card p-4 shadow-xs transition-colors";
  return href ? (
    <Link href={href} className={cn(cls, "hover:border-primary/40 hover:bg-accent/30")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function Delta({ value, goodWhenUp = true }: { value: number; goodWhenUp?: boolean }) {
  const up = value > 0.0005;
  const down = value < -0.0005;
  const good = (up && goodWhenUp) || (down && !goodWhenUp);
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn("inline-flex items-center gap-0.5 font-medium tabular-nums", up || down ? (good ? "text-success" : "text-destructive") : "")}>
      {(up || down) && <Icon className="size-3.5" />}
      {signedPct(value)}
    </span>
  );
}

const paceText: Record<PaceStatus, string> = { ok: "En ritmo", amarillo: "Desvío leve", rojo: "Desvío fuerte" };

export function PaceBadge({ status, deviation }: { status: PaceStatus; deviation?: number }) {
  const variant = status === "ok" ? "success" : status === "amarillo" ? "warning" : "danger";
  const dir = deviation === undefined || status === "ok" ? "" : deviation > 0 ? " · gasta de más" : " · atrasado";
  return (
    <Badge variant={variant}>
      <span className="size-1.5 rounded-full bg-current" />
      {paceText[status]}
      {dir}
    </Badge>
  );
}

const healthText: Record<Health, string> = { bien: "Bien", neutral: "Neutral", bajo: "Bajo" };

export function HealthDot({ health }: { health: Health }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      <span
        className={cn("size-2 rounded-full", health === "bien" ? "bg-success" : health === "neutral" ? "bg-warning" : "bg-destructive")}
      />
      {healthText[health]}
    </span>
  );
}

const statusText: Record<ReportStatus, string> = { borrador: "Borrador", revisado: "Revisado", publicado: "Publicado" };

export function ReportStatusBadge({ status }: { status: ReportStatus }) {
  const variant = status === "publicado" ? "success" : status === "revisado" ? "primary" : "outline";
  return <Badge variant={variant}>{statusText[status]}</Badge>;
}

export function PlatformBadge({ platform }: { platform: "meta" | "google" }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <span className={cn("size-2 rounded-sm", platform === "meta" ? "bg-chart-1" : "bg-chart-3")} />
      {platform === "meta" ? "Meta" : "Google"}
    </span>
  );
}

export function ProgressBar({ value, marker, tone = "primary" }: { value: number; marker?: number; tone?: "primary" | "warning" | "danger" | "success" }) {
  const color = { primary: "bg-primary", warning: "bg-warning", danger: "bg-destructive", success: "bg-success" }[tone];
  return (
    <div className="relative h-1.5 w-full rounded-full bg-muted">
      <div className={cn("h-full rounded-full", color)} style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }} />
      {marker !== undefined && (
        <div className="absolute -top-1 h-3.5 w-0.5 rounded bg-foreground/60" style={{ left: `${Math.min(100, marker * 100)}%` }} title="Esperado a hoy" />
      )}
    </div>
  );
}

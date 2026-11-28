import { useState } from "react";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Minus,
  Share2,
} from "lucide-react";

import type { HistoricalBulletinRow, TrackerCategoryKey } from "@/data/trackerData";
import {
  rowCutoffDateLabel,
  rowCutoffMovement,
  rowCutoffStatus,
  type DateKind,
} from "@/lib/bulletinStatus";

type MovementTone = "positive" | "risk" | "neutral";
type ForecastDeltas = { fadMonths: number; dofMonths: number; gcMonths: number };

function movementText(
  current: HistoricalBulletinRow,
  previous: HistoricalBulletinRow | undefined,
  category: TrackerCategoryKey,
  kind: DateKind
) {
  const previousStatus = previous ? rowCutoffStatus(previous, category, kind) : undefined;
  const currentStatus = rowCutoffStatus(current, category, kind);
  if (currentStatus === "unavailable") {
    return { label: "Unavailable now", tone: "neutral" as MovementTone };
  }
  if (previousStatus === "unavailable") {
    return { label: "Available again", tone: "positive" as MovementTone };
  }
  const movement = rowCutoffMovement(previous ?? null, current, category, kind);
  if (!movement) return { label: "Unavailable state", tone: "neutral" as MovementTone };
  if (movement.type === "stable") return { label: "Held", tone: "neutral" as MovementTone };
  return movement.type === "advancement"
    ? { label: `Advanced ${movement.label}`, tone: "positive" as MovementTone }
    : { label: `Retrogressed ${movement.label}`, tone: "risk" as MovementTone };
}

function MovementIcon({ tone }: { tone: MovementTone }) {
  const className = "h-3.5 w-3.5";
  if (tone === "positive") return <ArrowUpRight className={className} />;
  if (tone === "risk") return <ArrowDownLeft className={className} />;
  return <Minus className={className} />;
}

function formatForecastDelta(months: number) {
  if (Math.abs(months) < 0.05) return "No change";
  const rounded = Math.round(Math.abs(months) * 10) / 10;
  return months > 0 ? `+${rounded} mo later` : `-${rounded} mo earlier`;
}

export function BulletinComparisonPanel({
  category,
  categoryLabel,
  rows,
  forecastDeltas,
}: {
  category: TrackerCategoryKey;
  categoryLabel: string;
  rows: HistoricalBulletinRow[];
  forecastDeltas?: ForecastDeltas | null;
}) {
  const [shared, setShared] = useState(false);
  const [current, previous] = rows;
  if (!current || !previous) return null;

  const fields: Array<{ kind: DateKind; label: string }> = [
    { kind: "fad", label: "Final Action Date" },
    { kind: "dof", label: "Dates for Filing" },
  ];
  const movements = fields.map(field => rowCutoffMovement(previous, current, category, field.kind));
  const watchText = movements.some(movement => movement?.type === "retrogression")
    ? "Watch for another retrogression or a return to forward movement; the latest setback can widen both filing and final-action waits."
    : movements.every(movement => movement?.type === "stable")
      ? "Watch whether the held cutoffs begin moving next month. A second held month would reinforce a slower near-term pace, while movement would give the forecast a new signal."
      : "Watch whether the latest movement continues next month or reverses. One month is a signal, not a new long-run trend.";

  const shareSummary = async () => {
    const deltaText = forecastDeltas
      ? ` Forecast delta: FAD ${formatForecastDelta(forecastDeltas.fadMonths)}; DoF ${formatForecastDelta(forecastDeltas.dofMonths)}.`
      : " Forecast delta is not available yet.";
    const text = `${categoryLabel} India bulletin comparison — ${current.month} vs ${previous.month}. FAD ${rowCutoffDateLabel(current, category, "fad")} and DoF ${rowCutoffDateLabel(current, category, "dof")}.${deltaText} ${watchText}`;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: `${categoryLabel} India bulletin comparison`, text });
      } else {
        await navigator.clipboard.writeText(text);
      }
      setShared(true);
      window.setTimeout(() => setShared(false), 2200);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      await navigator.clipboard.writeText(text);
      setShared(true);
      window.setTimeout(() => setShared(false), 2200);
    }
  };

  return (
    <section
      aria-labelledby="bulletin-comparison-heading"
      className="rounded-lg border border-slate-300 bg-white"
    >
      <div className="flex flex-col gap-2 border-b border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
            Month-over-month comparison
          </p>
          <h2 id="bulletin-comparison-heading" className="mt-0.5 text-sm font-semibold text-slate-900">
            {categoryLabel} India cutoff movement
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-slate-500">{current.month} vs {previous.month}</span>
          <button
            type="button"
            onClick={shareSummary}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-600 hover:border-slate-400"
            aria-label="Share bulletin comparison summary"
          >
            {shared ? <Check className="h-3 w-3 text-emerald-600" /> : <Share2 className="h-3 w-3" />}
            {shared ? "Ready" : "Share"}
          </button>
        </div>
      </div>
      <div className="grid gap-3 p-4 md:grid-cols-2">
        {fields.map(field => {
          const movement = movementText(current, previous, category, field.kind);
          return (
            <div key={field.kind} className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">{field.label}</p>
              <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-end gap-2">
                <div>
                  <p className="text-[10px] text-slate-400">Previous</p>
                  <p className="mt-0.5 text-sm font-medium text-slate-600">{rowCutoffDateLabel(previous, category, field.kind)}</p>
                </div>
                <ArrowRight className="mb-1 h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
                <div className="text-right">
                  <p className="text-[10px] text-slate-400">Current</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900">{rowCutoffDateLabel(current, category, field.kind)}</p>
                </div>
              </div>
              <div className="mt-2 flex items-center gap-1 text-xs text-slate-600">
                <MovementIcon tone={movement.tone} />
                <span>{movement.label}</span>
              </div>
            </div>
          );
        })}
      </div>
      {forecastDeltas && (
        <div className="mx-4 mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-800">Forecast change since {previous.month}</p>
          <div className="mt-2 grid gap-2 text-xs text-emerald-950 sm:grid-cols-3">
            <p><span className="font-semibold">FAD:</span> {formatForecastDelta(forecastDeltas.fadMonths)}</p>
            <p><span className="font-semibold">DoF:</span> {formatForecastDelta(forecastDeltas.dofMonths)}</p>
            <p><span className="font-semibold">GC approval:</span> {formatForecastDelta(forecastDeltas.gcMonths)}</p>
          </div>
          <p className="mt-2 text-[11px] leading-4 text-emerald-900/80">Base-case P50 replay using the same priority date and assumptions. Positive values mean the estimate moved later.</p>
        </div>
      )}
      <div className="mx-4 mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-3 text-xs leading-5 text-amber-950">
        <p className="font-semibold text-amber-900">What to watch next month</p>
        <p className="mt-1">{watchText}</p>
      </div>
    </section>
  );
}

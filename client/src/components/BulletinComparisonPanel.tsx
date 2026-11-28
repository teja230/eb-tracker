import { ArrowDownLeft, ArrowRight, ArrowUpRight, Minus } from "lucide-react";

import type { HistoricalBulletinRow, TrackerCategoryKey } from "@/data/trackerData";
import {
  rowCutoffDateLabel,
  rowCutoffMovement,
  rowCutoffStatus,
  type DateKind,
} from "@/lib/bulletinStatus";

type MovementTone = "positive" | "risk" | "neutral";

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

export function BulletinComparisonPanel({
  category,
  categoryLabel,
  rows,
}: {
  category: TrackerCategoryKey;
  categoryLabel: string;
  rows: HistoricalBulletinRow[];
}) {
  const [current, previous] = rows;
  if (!current || !previous) return null;

  const fields: Array<{ kind: DateKind; label: string }> = [
    { kind: "fad", label: "Final Action Date" },
    { kind: "dof", label: "Dates for Filing" },
  ];

  return (
    <section
      aria-labelledby="bulletin-comparison-heading"
      className="rounded-lg border border-slate-300 bg-white"
    >
      <div className="flex flex-col gap-1 border-b border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
            Month-over-month comparison
          </p>
          <h2 id="bulletin-comparison-heading" className="mt-0.5 text-sm font-semibold text-slate-900">
            {categoryLabel} India cutoff movement
          </h2>
        </div>
        <span className="text-xs font-medium text-slate-500">
          {current.month} vs {previous.month}
        </span>
      </div>
      <div className="grid gap-3 p-4 md:grid-cols-2">
        {fields.map(field => {
          const movement = movementText(current, previous, category, field.kind);
          return (
            <div key={field.kind} className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                {field.label}
              </p>
              <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-end gap-2">
                <div>
                  <p className="text-[10px] text-slate-400">Previous</p>
                  <p className="mt-0.5 text-sm font-medium text-slate-600">
                    {rowCutoffDateLabel(previous, category, field.kind)}
                  </p>
                </div>
                <ArrowRight className="mb-1 h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
                <div className="text-right">
                  <p className="text-[10px] text-slate-400">Current</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900">
                    {rowCutoffDateLabel(current, category, field.kind)}
                  </p>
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
    </section>
  );
}

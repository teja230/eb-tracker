import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { HistoricalBulletinRow } from "@/data/trackerData";
import { buildBulletinBriefing } from "./BulletinBriefing";
import { BulletinComparisonPanel } from "./BulletinComparisonPanel";

const current: HistoricalBulletinRow = {
  month: "December 2026",
  eb1_fad: "2023-02-01",
  eb1_dof: "2024-07-01",
  eb2_fad: "2013-11-01",
  eb2_dof: "2015-01-15",
  eb3_fad: "2014-01-22",
  eb3_dof: "2015-01-15",
};

const previous: HistoricalBulletinRow = {
  ...current,
  month: "November 2026",
  eb3_fad: "2014-01-01",
};

describe("BulletinComparisonPanel", () => {
  it("explains that held cutoffs can still recalculate forecasts", () => {
    const briefing = buildBulletinBriefing("EB2", [current, previous]);
    expect(briefing?.forecastExplanation).toMatch(/bulletin month advanced/i);
    expect(briefing?.forecastExplanation).toMatch(/model recalculation/i);
  });

  it("does not show the held-cutoff explanation when a cutoff moves", () => {
    const briefing = buildBulletinBriefing("EB3", [current, previous]);
    expect(briefing?.forecastExplanation).toBeNull();
  });

  it("shows both months and explicit unavailable values", () => {
    const unavailableCurrent = {
      ...current,
      eb2_fad_status: "unavailable" as const,
    };
    render(
      <BulletinComparisonPanel
        category="EB2"
        categoryLabel="EB-2"
        rows={[unavailableCurrent, previous]}
      />
    );

    expect(screen.getByText("December 2026 vs November 2026")).toBeInTheDocument();
    expect(screen.getAllByText("Unavailable").length).toBeGreaterThan(0);
    expect(screen.getByText("Unavailable now")).toBeInTheDocument();
  });
});

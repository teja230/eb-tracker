import { describe, expect, it } from "vitest";

import {
  ARCHIVED_BULLETIN_TRACKER_HISTORY,
  BULLETIN_TRACKER_HISTORY,
  CURRENT_BULLETIN,
  DATA_FRESHNESS,
  EB_CATEGORIES,
  HISTORICAL_BULLETINS,
  I140_Q3_RECEIPTS_INDIA,
  I140_QUARTERLY_RECEIPTS_INDIA,
  I485_INVENTORY,
  categoryDemandInputs,
  I140_INDIA_APPROVALS,
  I485_PERFORMANCE,
  I485_INDIA_PENDING,
  SCENARIOS,
  TRACKER_SOURCE_LINKS,
  type HistoricalBulletinRow,
} from "./trackerData";
import {
  areConsecutiveBulletinMonths,
  bulletinMonthDiffInMonths,
  parseBulletinMonth,
  parseDateStr,
} from "@/lib/trackerUtils";

const DATE_KEYS: Array<keyof HistoricalBulletinRow> = [
  "eb1_fad",
  "eb1_dof",
  "eb2_fad",
  "eb2_dof",
  "eb3_fad",
  "eb3_dof",
];

function expectDofNotBeforeFad(history: HistoricalBulletinRow[]) {
  history.forEach(row => {
    expect(parseDateStr(row.eb1_dof).getTime()).toBeGreaterThanOrEqual(
      parseDateStr(row.eb1_fad).getTime()
    );
    expect(parseDateStr(row.eb2_dof).getTime()).toBeGreaterThanOrEqual(
      parseDateStr(row.eb2_fad).getTime()
    );
    expect(parseDateStr(row.eb3_dof).getTime()).toBeGreaterThanOrEqual(
      parseDateStr(row.eb3_fad).getTime()
    );
  });
}

describe("tracker bulletin data", () => {
  it("records the latest USCIS I-485 performance calibration separately from India inventory", () => {
    expect(I485_PERFORMANCE.period).toBe(
      "FY2026 Q4 (July 1, 2026 - September 30, 2026)"
    );
    expect(I485_PERFORMANCE.received).toBe(44961);
    expect(I485_PERFORMANCE.approved).toBe(32709);
    expect(I485_PERFORMANCE.denied).toBe(3909);
    expect(I485_PERFORMANCE.approved + I485_PERFORMANCE.denied).toBe(36618);
    expect(I485_PERFORMANCE.pending).toBe(274071);
    expect(I485_PERFORMANCE.pendingToCompletedQuarters).toBe(7.485);
    expect(I485_PERFORMANCE.derivedProcessingLagMonths).toBe(23);
    expect(
      TRACKER_SOURCE_LINKS.some(
        link => link.label === "USCIS I-485 Performance"
      )
    ).toBe(true);
  });

  it("uses the FY2026 Q3 India I-140 approval series for future demand", () => {
    expect(I140_INDIA_APPROVALS.EB1[2024]).toBe(9725);
    // EB2 includes both E21 and NIW; EB3 excludes EW3 other workers.
    expect(I140_INDIA_APPROVALS.EB2[2016]).toBe(46748 + 651);
    expect(I140_INDIA_APPROVALS.EB2[2026]).toBe(23032 + 632);
    expect(I140_INDIA_APPROVALS.EB3[2025]).toBe(2050 + 7921);
  });

  it("records the complementary FY2026 Q3 India I-140 receipt flow", () => {
    expect(I140_Q3_RECEIPTS_INDIA).toMatchObject({
      period: "FY2026 Q3",
      eb1: 3699,
      eb2: 12231,
      eb3: 3617,
      ew3: 2,
      total: 19549,
    });
  });

  it("keeps quarterly India receipts separate from the forecast demand inputs", () => {
    expect(I140_QUARTERLY_RECEIPTS_INDIA.map(row => row.eb2)).toEqual([
      9018, 9043, 12231,
    ]);
    for (const row of I140_QUARTERLY_RECEIPTS_INDIA) {
      expect(row.eb1 + row.eb2 + row.eb3 + row.ew3).toBe(row.total);
    }
    expect(categoryDemandInputs("EB2")).toEqual({
      i485: I485_INDIA_PENDING.EB2,
      i140: I140_INDIA_APPROVALS.EB2,
      partialInventoryYears: [2015],
    });
  });

  it("uses October inventory without assigning prior years or suppressed cells to exact year counts", () => {
    expect(I485_INVENTORY.asOf).toBe("October 5, 2026");
    expect(I485_INDIA_PENDING.EB1[2022]).toBe(3455);
    expect(I485_INDIA_PENDING.EB1[2023]).toBe(11425);
    expect(I485_INDIA_PENDING.EB2[2014]).toBe(20637);
    expect(I485_INDIA_PENDING.EB2[2015]).toBe(998);
    expect(I485_INDIA_PENDING.EB3[2014]).toBe(13209);
    expect(I485_INDIA_PENDING.EB3[2015]).toBe(155);
    expect(I485_INVENTORY.categories.EB2.years[2012]).toEqual({
      disclosed: 271,
      suppressedCells: 2,
    });
    expect(I485_INDIA_PENDING.EB2[2006]).toBeUndefined();
    expect(I485_INDIA_PENDING.EB1[2016]).toBeUndefined();
    expect(I485_INVENTORY.categories.EB1.years["Prior Years"].disclosed).toBe(
      1487
    );
    expect(I485_INVENTORY.categories.EB1.disclosedTotal).toBe(19140);
    expect(I485_INVENTORY.categories.EB2.disclosedTotal).toBe(27253);
    expect(I485_INVENTORY.categories.EB3.disclosedTotal).toBe(15180);
    for (const data of Object.values(I485_INVENTORY.categories)) {
      expect(
        Object.values(data.years).reduce((sum, year) => sum + year.disclosed, 0)
      ).toBe(data.disclosedTotal);
    }
  });

  it("keeps the model history aligned with CURRENT_BULLETIN", () => {
    expect(HISTORICAL_BULLETINS[0]).toEqual({
      month: "December 2026",
      eb1_fad: CURRENT_BULLETIN.eb1.fad,
      eb1_dof: CURRENT_BULLETIN.eb1.dof,
      eb2_fad: CURRENT_BULLETIN.eb2.fad,
      eb2_dof: CURRENT_BULLETIN.eb2.dof,
      eb3_fad: CURRENT_BULLETIN.eb3.fad,
      eb3_dof: CURRENT_BULLETIN.eb3.dof,
    });
    expect(HISTORICAL_BULLETINS.slice(0, 4).map(row => row.month)).toEqual([
      "December 2026",
      "November 2026",
      "October 2026",
      "September 2026",
    ]);
  });

  it("preserves a contiguous month-by-month model history for the forecast engine", () => {
    for (let i = 0; i < HISTORICAL_BULLETINS.length - 1; i++) {
      expect(
        bulletinMonthDiffInMonths(
          HISTORICAL_BULLETINS[i].month,
          HISTORICAL_BULLETINS[i + 1].month
        )
      ).toBe(1);
    }
  });

  it("stores valid FAD/DoF ordering across both model and tracker archive histories", () => {
    expectDofNotBeforeFad(HISTORICAL_BULLETINS);
    expectDofNotBeforeFad(BULLETIN_TRACKER_HISTORY);
  });

  it("adds a unique descending FY2020-FY2022 archive with full tracker continuity", () => {
    expect(ARCHIVED_BULLETIN_TRACKER_HISTORY).toHaveLength(36);
    expect(ARCHIVED_BULLETIN_TRACKER_HISTORY[0].month).toBe("Sep 2022");
    expect(
      ARCHIVED_BULLETIN_TRACKER_HISTORY[
        ARCHIVED_BULLETIN_TRACKER_HISTORY.length - 1
      ].month
    ).toBe("Oct 2019");

    const months = BULLETIN_TRACKER_HISTORY.map(row => row.month);
    expect(new Set(months).size).toBe(months.length);

    for (let i = 0; i < BULLETIN_TRACKER_HISTORY.length - 1; i++) {
      expect(
        parseBulletinMonth(BULLETIN_TRACKER_HISTORY[i].month).getTime()
      ).toBeGreaterThan(
        parseBulletinMonth(BULLETIN_TRACKER_HISTORY[i + 1].month).getTime()
      );
      expect(
        bulletinMonthDiffInMonths(
          BULLETIN_TRACKER_HISTORY[i].month,
          BULLETIN_TRACKER_HISTORY[i + 1].month
        )
      ).toBe(1);
    }

    expect(areConsecutiveBulletinMonths("Oct 2022", "Sep 2022")).toBe(true);
  });

  it("keeps the Current-to-date encoding for FY2021 EB-1 archive rows explicit", () => {
    const mar2021 = ARCHIVED_BULLETIN_TRACKER_HISTORY.find(
      row => row.month === "Mar 2021"
    );
    const apr2021 = ARCHIVED_BULLETIN_TRACKER_HISTORY.find(
      row => row.month === "Apr 2021"
    );
    const sep2021 = ARCHIVED_BULLETIN_TRACKER_HISTORY.find(
      row => row.month === "Sep 2021"
    );
    const oct2021 = ARCHIVED_BULLETIN_TRACKER_HISTORY.find(
      row => row.month === "Oct 2021"
    );
    const sep2022 = ARCHIVED_BULLETIN_TRACKER_HISTORY.find(
      row => row.month === "Sep 2022"
    );

    expect(mar2021?.eb1_dof).toBe("2021-03-01");
    expect(apr2021?.eb1_fad).toBe("2021-04-01");
    expect(apr2021?.eb1_dof).toBe("2021-04-01");
    expect(sep2021?.eb1_fad).toBe("2021-09-01");
    expect(sep2021?.eb1_dof).toBe("2021-09-01");
    expect(oct2021?.eb1_fad).toBe("2021-10-01");
    expect(oct2021?.eb1_dof).toBe("2021-10-01");
    expect(sep2022?.eb1_fad).toBe("2022-09-01");
    expect(sep2022?.eb1_dof).toBe("2022-09-01");
  });

  it("keeps corrected historical spot-check rows aligned with official DOS bulletins", () => {
    const apr2023 = HISTORICAL_BULLETINS.find(row => row.month === "Apr 2023");
    const jul2023 = HISTORICAL_BULLETINS.find(row => row.month === "Jul 2023");
    const jun2022 = ARCHIVED_BULLETIN_TRACKER_HISTORY.find(
      row => row.month === "Jun 2022"
    );

    expect(apr2023?.eb1_fad).toBe("2022-02-01");
    expect(jul2023?.eb1_fad).toBe("2022-02-01");
    expect(jun2022?.eb2_fad).toBe("2014-09-01");
  });

  it("keeps every stored cutoff string in ISO date format", () => {
    const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;

    BULLETIN_TRACKER_HISTORY.forEach(row => {
      DATE_KEYS.forEach(key => {
        expect(row[key]).toMatch(isoDatePattern);
      });
    });
  });

  it("keeps category metadata aligned with current bulletin values", () => {
    expect(EB_CATEGORIES.EB1.currentFAD).toBe(CURRENT_BULLETIN.eb1.fad);
    expect(EB_CATEGORIES.EB1.currentDoF).toBe(CURRENT_BULLETIN.eb1.dof);
    expect(EB_CATEGORIES.EB2.currentFAD).toBe(CURRENT_BULLETIN.eb2.fad);
    expect(EB_CATEGORIES.EB2.currentDoF).toBe(CURRENT_BULLETIN.eb2.dof);
    expect(EB_CATEGORIES.EB2.currentFADStatus).toBe("available");
    expect(EB_CATEGORIES.EB3.currentFAD).toBe(CURRENT_BULLETIN.eb3.fad);
    expect(EB_CATEGORIES.EB3.currentDoF).toBe(CURRENT_BULLETIN.eb3.dof);
  });

  it("keeps demand inputs positive with at least one I-485/I-140 overlap per category", () => {
    (Object.keys(EB_CATEGORIES) as Array<keyof typeof EB_CATEGORIES>).forEach(
      category => {
        const i485 = I485_INDIA_PENDING[category];
        const i140 = I140_INDIA_APPROVALS[category];

        expect(Object.values(i485).every(value => value > 0)).toBe(true);
        expect(Object.values(i140).every(value => value > 0)).toBe(true);

        const overlapYears = Object.keys(i485).filter(
          year => i140[Number(year)] !== undefined
        );
        expect(overlapYears.length).toBeGreaterThan(0);
      }
    );
  });

  it("keeps scenario metadata and source metadata populated for public trust surfaces", () => {
    Object.values(SCENARIOS).forEach(scenario => {
      expect(scenario.label).toBeTruthy();
      expect(scenario.probability).toMatch(/\d/);
      expect(scenario.description.length).toBeGreaterThan(40);
    });

    expect(DATA_FRESHNESS.modelVersion).toMatch(/^v\d+/);
    expect(DATA_FRESHNESS.lastVerified).toMatch(/\d{4}/);
    expect(TRACKER_SOURCE_LINKS.length).toBeGreaterThanOrEqual(3);
    TRACKER_SOURCE_LINKS.forEach(source => {
      expect(source.href).toMatch(/^https:\/\//);
      expect(source.detail.length).toBeGreaterThan(20);
    });
  });
});

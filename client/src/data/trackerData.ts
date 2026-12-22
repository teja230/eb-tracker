import inventory from "../../../data/i485_india_october_2026.json";
import quarterlyReceipts from "../../../data/i140_india_quarterly_receipts.json";
import approvals from "../../../data/i140_india_fy2026_q3.json";
import i485Performance from "../../../data/i485_performance_fy2026_q4.json";

export type TrackerCategoryKey = "EB1" | "EB2" | "EB3";
export type CutoffStatus = "available" | "unavailable";

export type CurrentBulletinCategory = {
  fad: string;
  dof: string;
  fadStatus?: CutoffStatus;
  dofStatus?: CutoffStatus;
};

export type HistoricalBulletinRow = {
  month: string;
  eb1_fad: string;
  eb1_dof: string;
  eb1_fad_status?: CutoffStatus;
  eb1_dof_status?: CutoffStatus;
  eb2_fad: string;
  eb2_dof: string;
  eb2_fad_status?: CutoffStatus;
  eb2_dof_status?: CutoffStatus;
  eb3_fad: string;
  eb3_dof: string;
  eb3_fad_status?: CutoffStatus;
  eb3_dof_status?: CutoffStatus;
};

// January 2027 Visa Bulletin data (most recent)
export const CURRENT_BULLETIN: {
  month: string;
  eb1: CurrentBulletinCategory;
  eb2: CurrentBulletinCategory;
  eb3: CurrentBulletinCategory;
} = {
  month: "January 2027",
  eb1: { fad: "2023-06-01", dof: "2024-07-01" },
  eb2: { fad: "2014-03-01", dof: "2015-01-15" },
  eb3: { fad: "2014-05-22", dof: "2015-01-15" },
};

export const DATA_FRESHNESS = {
  modelVersion: "v9",
  lastVerified: "December 22, 2026",
  currentBulletinPublished: "December 22, 2026",
  nextExpectedUpdate: "next official USCIS or DOS release",
  adjustmentChartNote:
    "Verify USCIS chart selection before filing I-485; the January DOS bulletin provides the published Final Action and Dates for Filing cutoffs. Forecast receipt lag is calibrated to USCIS FY2026 Q4 I-485 performance.",
};

// USCIS FY2026 Q4 I-485 performance data (Jul–Sep 2026). This is a national
// service-center operations signal, not an India priority-date inventory. The
// derived lag is used as a floor for the modeled receipt timeline.
export const I485_PERFORMANCE = i485Performance;

// Quarterly petitions received, not applicants waiting by priority date.
// EB3 includes skilled workers/professionals; EW3 is reported separately.
export const I140_QUARTERLY_RECEIPTS_INDIA = quarterlyReceipts;
export const I140_Q3_RECEIPTS_INDIA =
  quarterlyReceipts[quarterlyReceipts.length - 1];
export const I485_INVENTORY = inventory;

export const TRACKER_SOURCE_LINKS = [
  {
    label: "DOS Visa Bulletin",
    href: "https://travel.state.gov/content/travel/en/legal/visa-law0/visa-bulletin.html",
    detail: "Official monthly Final Action Date and Dates for Filing source.",
  },
  {
    label: "USCIS Visa Bulletin Info",
    href: "https://www.uscis.gov/visabulletininfo",
    detail:
      "USCIS adjustment-of-status chart selection and visa availability information.",
  },
  {
    label: "USCIS Pending Inventory",
    href: I485_INVENTORY.sourceUrl,
    detail:
      "October 5, 2026 India I-485 inventory by priority date; suppressed counts remain undisclosed and partially filed years need a demand proxy.",
  },
  {
    label: "USCIS I-140 Data",
    href: "https://www.uscis.gov/sites/default/files/document/data/i140_rec_by_class_country_fy2026_q3_v1.xlsx",
    detail:
      "FY2026 Q3 India I-140 approvals by fiscal year and preference, used as a proxy for future demand beyond filed inventory.",
  },
  {
    label: "USCIS I-485 Performance",
    href: I485_PERFORMANCE.sourceUrl,
    detail:
      "FY2026 Q4 national I-485 receipts, approvals, denials, and pending workload used to calibrate operational receipt lag.",
  },
  {
    label: "USCIS I-140 Receipts",
    href: I140_Q3_RECEIPTS_INDIA.sourceUrl,
    detail:
      "FY2026 Q3 India receipt flow; quarterly history is shown separately from the priority-date queue.",
  },
];

// ─── DEMAND DENSITY DATA (HYBRID: I-485 INVENTORY + I-140 APPROVALS) ─────────
//
// Two data sources, used in a hybrid model:
//
// 1. I-485 Pending Inventory (USCIS, as of October 5, 2026)
//    Source: eb_inventory_october_2026_v1.xlsx from uscis.gov
//    Filed applications at each priority date year, including cases still being
//    processed with available visas. Only available for PD years
//    where applicants have been able to file (i.e., PD before the DoF cutoff).
//
// 2. I-140 Approval Counts (USCIS Form I-140 Receipts and Current Status,
//    FY2026 Q3; queried July 2026). The companion quarterly performance report
//    records 19,549 India receipts in FY2026 Q3; those receipts are retained as
//    a flow signal but are not added to queue depth because receipts do not carry
//    the priority-date distribution needed for a direct inventory estimate.
//    Proxy for future demand in PD years beyond I-485 coverage. Not a direct
//    measure of queue depth (receipt fiscal year ≠ PD year), but an available
//    signal for years where no one has been able to file I-485 yet.
//
// Hybrid logic: Use I-485 inventory where it exists (most accurate for near-term
// PD years). Fall back to I-140 approvals for years beyond inventory coverage.

export const I485_INDIA_PENDING: Record<
  TrackerCategoryKey,
  Record<number, number>
> = Object.fromEntries(
  Object.entries(inventory.categories).map(([category, data]) => [
    category,
    Object.fromEntries(
      Object.entries(data.years)
        .filter(
          ([year, value]) => year !== "Prior Years" && value.disclosed > 0
        )
        .map(([year, value]) => [Number(year), value.disclosed])
    ),
  ])
) as Record<TrackerCategoryKey, Record<number, number>>;

export function categoryDemandInputs(category: TrackerCategoryKey) {
  return {
    i485: I485_INDIA_PENDING[category],
    i140: I140_INDIA_APPROVALS[category],
    partialInventoryYears:
      inventory.categories[category].partialPriorityDateYears,
  };
}

export const I140_INDIA_APPROVALS: Record<
  TrackerCategoryKey,
  Record<number, number>
> = {
  EB1: approvals.eb1_approval_series,
  EB2: approvals.eb2_approval_series,
  EB3: approvals.eb3_approval_series,
};

// EB Category metadata — order determines tab display order (EB-1, EB-2, EB-3)
export const EB_CATEGORIES = {
  EB1: {
    label: "EB-1",
    name: "Priority Workers / Multinational Managers",
    currentFAD: CURRENT_BULLETIN.eb1.fad,
    currentDoF: CURRENT_BULLETIN.eb1.dof,
    rates: {
      optimistic: 2.5,
      base: 1.5,
      conservative: 0.8,
      pessimistic: 0.4,
    },
    dofLeadMonths: 8,
    gcLagMonths: 12,
    annualVisas: 2500,
    density: { category: "EB1" as const },
    currentFADStatus: CURRENT_BULLETIN.eb1.fadStatus ?? "available",
    currentDoFStatus: CURRENT_BULLETIN.eb1.dofStatus ?? "available",
    notes:
      "The October 2026 inventory discloses at least 19,140 EB-1 India I-485s, including 11,425 in PD-2023; five cells remain suppressed. January advances the EB-1 India FAD to Jun 1, 2023 while the DoF remains Jul 1, 2024.",
  },
  EB2: {
    label: "EB-2",
    name: "Advanced Degree / Exceptional Ability",
    currentFAD: CURRENT_BULLETIN.eb2.fad,
    currentDoF: CURRENT_BULLETIN.eb2.dof,
    rates: {
      optimistic: 1.625,
      base: 0.85,
      conservative: 0.45,
      pessimistic: 0.275,
    },
    dofLeadMonths: 6,
    gcLagMonths: 15,
    annualVisas: 2850,
    density: { category: "EB2" as const },
    currentFADStatus: CURRENT_BULLETIN.eb2.fadStatus ?? "available",
    currentDoFStatus: CURRENT_BULLETIN.eb2.dofStatus ?? "available",
    notes:
      "The October 2026 inventory discloses at least 27,253 EB-2 India I-485s, including 20,637 in PD-2014 and 998 in PD-2015; 51 cells remain suppressed. January advances the EB-2 India FAD to Mar 1, 2014 while the DoF remains Jan 15, 2015.",
  },
  EB3: {
    label: "EB-3",
    name: "Skilled Workers / Professionals",
    currentFAD: CURRENT_BULLETIN.eb3.fad,
    currentDoF: CURRENT_BULLETIN.eb3.dof,
    rates: {
      optimistic: 1.2,
      base: 0.6,
      conservative: 0.35,
      pessimistic: 0.2,
    },
    dofLeadMonths: 6,
    gcLagMonths: 18,
    annualVisas: 3000,
    density: { category: "EB3" as const },
    currentFADStatus: CURRENT_BULLETIN.eb3.fadStatus ?? "available",
    currentDoFStatus: CURRENT_BULLETIN.eb3.dofStatus ?? "available",
    notes:
      "The October 2026 inventory discloses at least 15,180 EB-3 India I-485s, including 13,209 in PD-2014 and 155 in PD-2015; 61 cells remain suppressed. January advances the EB-3 India FAD to May 22, 2014 while the DoF remains Jan 15, 2015.",
  },
};

export const SCENARIOS = {
  optimistic: {
    label: "Optimistic",
    probability: "10–15%",
    color: "#10b981",
    tailwindColor: "emerald",
    spillover: "60k+ extra EB visas (FY2027 materializes at scale)",
    description:
      "Large FY2027 spillover materializes. 75-country ban persists through Sept 2026, generating 60k+ extra EB visas. Movement resumes early in FY2027 after the July/August unavailability and summer stall. Historical parallel: COVID FY2021–22 created 120k+ extra EB visas.",
  },
  base: {
    label: "Base Case",
    probability: "35%",
    color: "#3b82f6",
    tailwindColor: "blue",
    spillover: "30–40k extra EB visas (moderate spillover)",
    description:
      "Moderate FY2027 spillover but FY2026 correction continues through summer. USCIS stays on Table A (Final Action Dates). Minimal or corrective movement through September, with recovery modeled from FY2027.",
  },
  conservative: {
    label: "Conservative",
    probability: "35%",
    color: "#f59e0b",
    tailwindColor: "amber",
    spillover: "No spillover, reversion to pre-FY2026 pace",
    description:
      'Ban reversed or scaled back, spillover limited. Feb–Apr movement confirmed artificial ("boomerang effect" per Oppenheim), then corrected by June-August. Reverts to pre-FY2026 pace of 2–4 months/year.',
  },
  pessimistic: {
    label: "Pessimistic",
    probability: "15–20%",
    color: "#ef4444",
    tailwindColor: "red",
    spillover: "Stagnation / retrogression",
    description:
      "DOS continues retrogression or reopens unavailability during FY2027. Ban reversed, demand surge from pent-up I-485 filings. Pace drops below the pre-FY2026 baseline.",
  },
};

// Forecast-model history (most recent first)
// ALL values verified against official travel.state.gov bulletins (Oct 2022 – January 2027)
// EB-1 India "C" (Current) in Oct–Dec 2022 represented using bulletin month date.
export const HISTORICAL_BULLETINS: HistoricalBulletinRow[] = [
  {
    month: "January 2027",
    eb1_fad: "2023-06-01",
    eb1_dof: "2024-07-01",
    eb2_fad: "2014-03-01",
    eb2_dof: "2015-01-15",
    eb3_fad: "2014-05-22",
    eb3_dof: "2015-01-15",
  },
  {
    month: "December 2026",
    eb1_fad: "2023-02-01",
    eb1_dof: "2024-07-01",
    eb2_fad: "2013-11-01",
    eb2_dof: "2015-01-15",
    eb3_fad: "2014-01-22",
    eb3_dof: "2015-01-15",
  },
  {
    month: "November 2026",
    eb1_fad: "2023-02-01",
    eb1_dof: "2024-07-01",
    eb2_fad: "2013-11-01",
    eb2_dof: "2015-01-15",
    eb3_fad: "2014-01-22",
    eb3_dof: "2015-01-15",
  },
  {
    month: "October 2026",
    eb1_fad: "2023-02-01",
    eb1_dof: "2024-07-01",
    eb2_fad: "2013-11-01",
    eb2_dof: "2015-01-15",
    eb3_fad: "2014-01-01",
    eb3_dof: "2015-01-15",
  },
  {
    month: "September 2026",
    eb1_fad: "2022-10-15",
    eb1_dof: "2023-12-01",
    eb2_fad: "2014-07-15",
    eb2_fad_status: "unavailable",
    eb2_dof: "2015-01-15",
    eb3_fad: "2014-01-01",
    eb3_dof: "2015-01-15",
  },
  {
    month: "August 2026",
    eb1_fad: "2022-10-15",
    eb1_dof: "2023-12-01",
    eb2_fad: "2014-07-15",
    eb2_fad_status: "unavailable",
    eb2_dof: "2015-01-15",
    eb3_fad: "2014-01-01",
    eb3_dof: "2015-01-15",
  },
  {
    month: "July 2026",
    eb1_fad: "2022-10-15",
    eb1_dof: "2023-12-01",
    eb2_fad: "2014-07-15",
    eb2_fad_status: "unavailable",
    eb2_dof: "2015-01-15",
    eb3_fad: "2014-01-01",
    eb3_dof: "2015-01-15",
  },
  {
    month: "June 2026",
    eb1_fad: "2022-12-15",
    eb1_dof: "2023-12-01",
    eb2_fad: "2013-09-01",
    eb2_dof: "2015-01-15",
    eb3_fad: "2013-12-15",
    eb3_dof: "2015-01-15",
  },
  {
    month: "May 2026",
    eb1_fad: "2023-04-01",
    eb1_dof: "2023-12-01",
    eb2_fad: "2014-07-15",
    eb2_dof: "2015-01-15",
    eb3_fad: "2013-11-15",
    eb3_dof: "2015-01-15",
  },
  {
    month: "Apr 2026",
    eb1_fad: "2023-04-01",
    eb1_dof: "2023-12-01",
    eb2_fad: "2014-07-15",
    eb2_dof: "2015-01-15",
    eb3_fad: "2013-11-15",
    eb3_dof: "2015-01-15",
  },
  {
    month: "Mar 2026",
    eb1_fad: "2023-03-01",
    eb1_dof: "2023-12-01",
    eb2_fad: "2013-09-15",
    eb2_dof: "2014-11-01",
    eb3_fad: "2013-11-15",
    eb3_dof: "2014-08-15",
  },
  {
    month: "Feb 2026",
    eb1_fad: "2023-02-01",
    eb1_dof: "2023-08-01",
    eb2_fad: "2013-07-15",
    eb2_dof: "2013-12-01",
    eb3_fad: "2013-11-15",
    eb3_dof: "2014-08-15",
  },
  {
    month: "Jan 2026",
    eb1_fad: "2023-02-01",
    eb1_dof: "2023-08-01",
    eb2_fad: "2013-07-15",
    eb2_dof: "2013-12-01",
    eb3_fad: "2013-11-15",
    eb3_dof: "2014-08-15",
  },
  {
    month: "Dec 2025",
    eb1_fad: "2022-03-15",
    eb1_dof: "2023-04-15",
    eb2_fad: "2013-05-15",
    eb2_dof: "2013-12-01",
    eb3_fad: "2013-09-22",
    eb3_dof: "2014-08-15",
  },
  {
    month: "Nov 2025",
    eb1_fad: "2022-02-15",
    eb1_dof: "2023-04-15",
    eb2_fad: "2013-04-01",
    eb2_dof: "2013-12-01",
    eb3_fad: "2013-08-22",
    eb3_dof: "2014-08-15",
  },
  {
    month: "Oct 2025",
    eb1_fad: "2022-02-15",
    eb1_dof: "2023-04-15",
    eb2_fad: "2013-04-01",
    eb2_dof: "2013-12-01",
    eb3_fad: "2013-08-22",
    eb3_dof: "2014-08-15",
  },
  {
    month: "Sep 2025",
    eb1_fad: "2022-02-15",
    eb1_dof: "2022-04-15",
    eb2_fad: "2013-01-01",
    eb2_dof: "2013-02-01",
    eb3_fad: "2013-05-22",
    eb3_dof: "2013-06-08",
  },
  {
    month: "Aug 2025",
    eb1_fad: "2022-02-15",
    eb1_dof: "2022-04-15",
    eb2_fad: "2013-01-01",
    eb2_dof: "2013-02-01",
    eb3_fad: "2013-05-22",
    eb3_dof: "2013-06-08",
  },
  {
    month: "Jul 2025",
    eb1_fad: "2022-02-15",
    eb1_dof: "2022-04-15",
    eb2_fad: "2013-01-01",
    eb2_dof: "2013-02-01",
    eb3_fad: "2013-04-22",
    eb3_dof: "2013-06-08",
  },
  {
    month: "Jun 2025",
    eb1_fad: "2022-02-15",
    eb1_dof: "2022-04-15",
    eb2_fad: "2013-01-01",
    eb2_dof: "2013-02-01",
    eb3_fad: "2013-04-15",
    eb3_dof: "2013-06-08",
  },
  {
    month: "May 2025",
    eb1_fad: "2022-02-15",
    eb1_dof: "2022-04-15",
    eb2_fad: "2013-01-01",
    eb2_dof: "2013-02-01",
    eb3_fad: "2013-04-15",
    eb3_dof: "2013-06-08",
  },
  {
    month: "Apr 2025",
    eb1_fad: "2022-02-15",
    eb1_dof: "2022-04-15",
    eb2_fad: "2013-01-01",
    eb2_dof: "2013-02-01",
    eb3_fad: "2013-04-01",
    eb3_dof: "2013-06-08",
  },
  {
    month: "Mar 2025",
    eb1_fad: "2022-02-01",
    eb1_dof: "2022-04-15",
    eb2_fad: "2012-12-01",
    eb2_dof: "2013-01-01",
    eb3_fad: "2013-02-01",
    eb3_dof: "2013-06-08",
  },
  {
    month: "Feb 2025",
    eb1_fad: "2022-02-01",
    eb1_dof: "2022-04-15",
    eb2_fad: "2012-10-15",
    eb2_dof: "2013-01-01",
    eb3_fad: "2012-12-15",
    eb3_dof: "2013-06-08",
  },
  {
    month: "Jan 2025",
    eb1_fad: "2022-02-01",
    eb1_dof: "2022-04-15",
    eb2_fad: "2012-10-01",
    eb2_dof: "2013-01-01",
    eb3_fad: "2012-12-01",
    eb3_dof: "2013-06-08",
  },
  {
    month: "Dec 2024",
    eb1_fad: "2022-02-01",
    eb1_dof: "2022-04-15",
    eb2_fad: "2012-08-01",
    eb2_dof: "2013-01-01",
    eb3_fad: "2012-11-08",
    eb3_dof: "2013-06-08",
  },
  {
    month: "Nov 2024",
    eb1_fad: "2022-02-01",
    eb1_dof: "2022-04-15",
    eb2_fad: "2012-07-15",
    eb2_dof: "2013-01-01",
    eb3_fad: "2012-11-01",
    eb3_dof: "2013-06-08",
  },
  {
    month: "Oct 2024",
    eb1_fad: "2022-02-01",
    eb1_dof: "2022-04-15",
    eb2_fad: "2012-07-15",
    eb2_dof: "2013-01-01",
    eb3_fad: "2012-11-01",
    eb3_dof: "2013-06-08",
  },
  {
    month: "Sep 2024",
    eb1_fad: "2022-02-01",
    eb1_dof: "2022-02-08",
    eb2_fad: "2012-07-15",
    eb2_dof: "2012-07-22",
    eb3_fad: "2012-10-22",
    eb3_dof: "2012-11-01",
  },
  {
    month: "Aug 2024",
    eb1_fad: "2022-02-01",
    eb1_dof: "2022-02-08",
    eb2_fad: "2012-07-15",
    eb2_dof: "2012-07-22",
    eb3_fad: "2012-10-22",
    eb3_dof: "2012-11-01",
  },
  {
    month: "Jul 2024",
    eb1_fad: "2022-02-01",
    eb1_dof: "2022-02-08",
    eb2_fad: "2012-06-15",
    eb2_dof: "2012-06-22",
    eb3_fad: "2012-09-22",
    eb3_dof: "2012-10-01",
  },
  {
    month: "Jun 2024",
    eb1_fad: "2021-03-01",
    eb1_dof: "2021-04-01",
    eb2_fad: "2012-04-15",
    eb2_dof: "2012-05-15",
    eb3_fad: "2012-08-22",
    eb3_dof: "2012-09-15",
  },
  {
    month: "May 2024",
    eb1_fad: "2021-03-01",
    eb1_dof: "2021-04-01",
    eb2_fad: "2012-04-15",
    eb2_dof: "2012-05-15",
    eb3_fad: "2012-08-15",
    eb3_dof: "2012-09-15",
  },
  {
    month: "Apr 2024",
    eb1_fad: "2021-03-01",
    eb1_dof: "2021-04-01",
    eb2_fad: "2012-04-15",
    eb2_dof: "2012-05-15",
    eb3_fad: "2012-08-15",
    eb3_dof: "2012-09-15",
  },
  {
    month: "Mar 2024",
    eb1_fad: "2020-10-01",
    eb1_dof: "2021-01-01",
    eb2_fad: "2012-03-01",
    eb2_dof: "2012-05-15",
    eb3_fad: "2012-07-01",
    eb3_dof: "2012-08-01",
  },
  {
    month: "Feb 2024",
    eb1_fad: "2020-09-01",
    eb1_dof: "2021-01-01",
    eb2_fad: "2012-03-01",
    eb2_dof: "2012-05-15",
    eb3_fad: "2012-07-01",
    eb3_dof: "2012-08-01",
  },
  {
    month: "Jan 2024",
    eb1_fad: "2020-09-01",
    eb1_dof: "2021-01-01",
    eb2_fad: "2012-03-01",
    eb2_dof: "2012-05-15",
    eb3_fad: "2012-06-01",
    eb3_dof: "2012-08-01",
  },
  {
    month: "Dec 2023",
    eb1_fad: "2017-01-01",
    eb1_dof: "2019-07-01",
    eb2_fad: "2012-01-01",
    eb2_dof: "2012-05-15",
    eb3_fad: "2012-05-01",
    eb3_dof: "2012-08-01",
  },
  {
    month: "Nov 2023",
    eb1_fad: "2017-01-01",
    eb1_dof: "2019-07-01",
    eb2_fad: "2012-01-01",
    eb2_dof: "2012-05-15",
    eb3_fad: "2012-05-01",
    eb3_dof: "2012-08-01",
  },
  {
    month: "Oct 2023",
    eb1_fad: "2017-01-01",
    eb1_dof: "2019-07-01",
    eb2_fad: "2012-01-01",
    eb2_dof: "2012-05-15",
    eb3_fad: "2012-05-01",
    eb3_dof: "2012-08-01",
  },
  {
    month: "Sep 2023",
    eb1_fad: "2012-01-01",
    eb1_dof: "2022-06-01",
    eb2_fad: "2011-01-01",
    eb2_dof: "2012-05-01",
    eb3_fad: "2009-01-01",
    eb3_dof: "2012-08-01",
  },
  {
    month: "Aug 2023",
    eb1_fad: "2012-01-01",
    eb1_dof: "2022-06-01",
    eb2_fad: "2011-01-01",
    eb2_dof: "2012-05-01",
    eb3_fad: "2009-01-01",
    eb3_dof: "2012-08-01",
  },
  {
    month: "Jul 2023",
    eb1_fad: "2022-02-01",
    eb1_dof: "2022-06-01",
    eb2_fad: "2011-01-01",
    eb2_dof: "2012-05-01",
    eb3_fad: "2009-01-01",
    eb3_dof: "2012-08-01",
  },
  {
    month: "Jun 2023",
    eb1_fad: "2022-02-01",
    eb1_dof: "2022-06-01",
    eb2_fad: "2011-01-01",
    eb2_dof: "2012-05-01",
    eb3_fad: "2012-06-15",
    eb3_dof: "2012-08-01",
  },
  {
    month: "May 2023",
    eb1_fad: "2022-02-01",
    eb1_dof: "2022-06-01",
    eb2_fad: "2011-01-01",
    eb2_dof: "2012-05-01",
    eb3_fad: "2012-06-15",
    eb3_dof: "2012-08-01",
  },
  {
    month: "Apr 2023",
    eb1_fad: "2022-02-01",
    eb1_dof: "2022-06-01",
    eb2_fad: "2011-01-01",
    eb2_dof: "2012-05-01",
    eb3_fad: "2012-06-15",
    eb3_dof: "2012-08-01",
  },
  {
    month: "Mar 2023",
    eb1_fad: "2022-02-01",
    eb1_dof: "2022-06-01",
    eb2_fad: "2011-10-08",
    eb2_dof: "2012-05-01",
    eb3_fad: "2012-06-15",
    eb3_dof: "2012-08-01",
  },
  {
    month: "Feb 2023",
    eb1_fad: "2022-02-01",
    eb1_dof: "2022-06-01",
    eb2_fad: "2011-10-08",
    eb2_dof: "2012-05-01",
    eb3_fad: "2012-06-15",
    eb3_dof: "2012-08-01",
  },
  {
    month: "Jan 2023",
    eb1_fad: "2022-02-01",
    eb1_dof: "2022-06-01",
    eb2_fad: "2011-10-08",
    eb2_dof: "2012-05-01",
    eb3_fad: "2012-06-15",
    eb3_dof: "2012-08-01",
  },
  {
    month: "Dec 2022",
    eb1_fad: "2022-12-01",
    eb1_dof: "2022-12-01",
    eb2_fad: "2011-10-08",
    eb2_dof: "2012-05-01",
    eb3_fad: "2012-06-15",
    eb3_dof: "2012-08-01",
  },
  {
    month: "Nov 2022",
    eb1_fad: "2022-11-01",
    eb1_dof: "2022-11-01",
    eb2_fad: "2012-04-01",
    eb2_dof: "2012-05-01",
    eb3_fad: "2012-04-01",
    eb3_dof: "2012-07-01",
  },
  {
    month: "Oct 2022",
    eb1_fad: "2022-10-01",
    eb1_dof: "2022-10-01",
    eb2_fad: "2012-04-01",
    eb2_dof: "2012-05-01",
    eb3_fad: "2012-04-01",
    eb3_dof: "2012-07-01",
  },
];

// Bulletin Tracker archive-only history (most recent first)
// Verified against official travel.state.gov bulletins for FY2022, FY2021, and FY2020.
// EB-1 India "C" (Current) is represented using the bulletin month date.
export const ARCHIVED_BULLETIN_TRACKER_HISTORY: HistoricalBulletinRow[] = [
  {
    month: "Sep 2022",
    eb1_fad: "2022-09-01",
    eb1_dof: "2022-09-01",
    eb2_fad: "2014-12-01",
    eb2_dof: "2015-01-01",
    eb3_fad: "2012-02-15",
    eb3_dof: "2012-02-22",
  },
  {
    month: "Aug 2022",
    eb1_fad: "2022-08-01",
    eb1_dof: "2022-08-01",
    eb2_fad: "2014-12-01",
    eb2_dof: "2015-01-01",
    eb3_fad: "2012-02-15",
    eb3_dof: "2012-02-22",
  },
  {
    month: "Jul 2022",
    eb1_fad: "2022-07-01",
    eb1_dof: "2022-07-01",
    eb2_fad: "2014-12-01",
    eb2_dof: "2015-01-01",
    eb3_fad: "2012-01-15",
    eb3_dof: "2012-01-22",
  },
  {
    month: "Jun 2022",
    eb1_fad: "2022-06-01",
    eb1_dof: "2022-06-01",
    eb2_fad: "2014-09-01",
    eb2_dof: "2014-12-01",
    eb3_fad: "2012-01-15",
    eb3_dof: "2012-01-22",
  },
  {
    month: "May 2022",
    eb1_fad: "2022-05-01",
    eb1_dof: "2022-05-01",
    eb2_fad: "2013-09-01",
    eb2_dof: "2014-12-01",
    eb3_fad: "2012-01-15",
    eb3_dof: "2012-01-22",
  },
  {
    month: "Apr 2022",
    eb1_fad: "2022-04-01",
    eb1_dof: "2022-04-01",
    eb2_fad: "2013-07-08",
    eb2_dof: "2014-09-01",
    eb3_fad: "2012-01-15",
    eb3_dof: "2012-01-22",
  },
  {
    month: "Mar 2022",
    eb1_fad: "2022-03-01",
    eb1_dof: "2022-03-01",
    eb2_fad: "2013-05-01",
    eb2_dof: "2013-09-01",
    eb3_fad: "2012-01-15",
    eb3_dof: "2012-01-22",
  },
  {
    month: "Feb 2022",
    eb1_fad: "2022-02-01",
    eb1_dof: "2022-02-01",
    eb2_fad: "2013-01-01",
    eb2_dof: "2013-09-01",
    eb3_fad: "2012-01-15",
    eb3_dof: "2012-01-22",
  },
  {
    month: "Jan 2022",
    eb1_fad: "2022-01-01",
    eb1_dof: "2022-01-01",
    eb2_fad: "2012-07-08",
    eb2_dof: "2013-07-08",
    eb3_fad: "2012-01-15",
    eb3_dof: "2012-01-22",
  },
  {
    month: "Dec 2021",
    eb1_fad: "2021-12-01",
    eb1_dof: "2021-12-01",
    eb2_fad: "2012-05-01",
    eb2_dof: "2013-07-08",
    eb3_fad: "2012-01-15",
    eb3_dof: "2012-01-22",
  },
  {
    month: "Nov 2021",
    eb1_fad: "2021-11-01",
    eb1_dof: "2021-11-01",
    eb2_fad: "2011-12-01",
    eb2_dof: "2013-01-08",
    eb3_fad: "2012-01-15",
    eb3_dof: "2012-01-22",
  },
  {
    month: "Oct 2021",
    eb1_fad: "2021-10-01",
    eb1_dof: "2021-10-01",
    eb2_fad: "2011-09-01",
    eb2_dof: "2012-07-08",
    eb3_fad: "2014-01-01",
    eb3_dof: "2014-01-08",
  },
  {
    month: "Sep 2021",
    eb1_fad: "2021-09-01",
    eb1_dof: "2021-09-01",
    eb2_fad: "2011-09-01",
    eb2_dof: "2011-12-01",
    eb3_fad: "2014-01-01",
    eb3_dof: "2014-03-01",
  },
  {
    month: "Aug 2021",
    eb1_fad: "2021-08-01",
    eb1_dof: "2021-08-01",
    eb2_fad: "2011-06-01",
    eb2_dof: "2011-12-01",
    eb3_fad: "2013-07-01",
    eb3_dof: "2014-02-01",
  },
  {
    month: "Jul 2021",
    eb1_fad: "2021-07-01",
    eb1_dof: "2021-07-01",
    eb2_fad: "2011-06-01",
    eb2_dof: "2011-12-01",
    eb3_fad: "2013-01-01",
    eb3_dof: "2014-02-01",
  },
  {
    month: "Jun 2021",
    eb1_fad: "2021-06-01",
    eb1_dof: "2021-06-01",
    eb2_fad: "2010-12-01",
    eb2_dof: "2011-08-01",
    eb3_fad: "2011-11-01",
    eb3_dof: "2014-01-01",
  },
  {
    month: "May 2021",
    eb1_fad: "2021-05-01",
    eb1_dof: "2021-05-01",
    eb2_fad: "2010-08-01",
    eb2_dof: "2011-05-15",
    eb3_fad: "2011-02-01",
    eb3_dof: "2014-01-01",
  },
  {
    month: "Apr 2021",
    eb1_fad: "2021-04-01",
    eb1_dof: "2021-04-01",
    eb2_fad: "2010-05-01",
    eb2_dof: "2011-05-15",
    eb3_fad: "2010-09-01",
    eb3_dof: "2014-01-01",
  },
  {
    month: "Mar 2021",
    eb1_fad: "2020-08-01",
    eb1_dof: "2021-03-01",
    eb2_fad: "2010-01-15",
    eb2_dof: "2011-05-15",
    eb3_fad: "2010-07-01",
    eb3_dof: "2014-01-01",
  },
  {
    month: "Feb 2021",
    eb1_fad: "2020-01-01",
    eb1_dof: "2020-11-01",
    eb2_fad: "2009-10-12",
    eb2_dof: "2011-05-15",
    eb3_fad: "2010-04-01",
    eb3_dof: "2014-01-01",
  },
  {
    month: "Jan 2021",
    eb1_fad: "2019-09-01",
    eb1_dof: "2020-11-01",
    eb2_fad: "2009-10-08",
    eb2_dof: "2011-05-15",
    eb3_fad: "2010-03-22",
    eb3_dof: "2014-01-01",
  },
  {
    month: "Dec 2020",
    eb1_fad: "2019-04-01",
    eb1_dof: "2020-11-01",
    eb2_fad: "2009-10-01",
    eb2_dof: "2011-05-15",
    eb3_fad: "2010-03-15",
    eb3_dof: "2014-01-01",
  },
  {
    month: "Nov 2020",
    eb1_fad: "2018-12-01",
    eb1_dof: "2020-09-01",
    eb2_fad: "2009-09-22",
    eb2_dof: "2011-05-15",
    eb3_fad: "2010-03-01",
    eb3_dof: "2015-01-01",
  },
  {
    month: "Oct 2020",
    eb1_fad: "2018-06-01",
    eb1_dof: "2020-09-01",
    eb2_fad: "2009-09-01",
    eb2_dof: "2011-05-15",
    eb3_fad: "2010-01-15",
    eb3_dof: "2015-01-01",
  },
  {
    month: "Sep 2020",
    eb1_fad: "2018-03-01",
    eb1_dof: "2018-07-01",
    eb2_fad: "2009-07-08",
    eb2_dof: "2009-08-15",
    eb3_fad: "2009-10-01",
    eb3_dof: "2010-02-01",
  },
  {
    month: "Aug 2020",
    eb1_fad: "2018-02-08",
    eb1_dof: "2018-07-01",
    eb2_fad: "2009-07-08",
    eb2_dof: "2009-08-15",
    eb3_fad: "2009-10-01",
    eb3_dof: "2010-02-01",
  },
  {
    month: "Jul 2020",
    eb1_fad: "2017-05-08",
    eb1_dof: "2017-08-01",
    eb2_fad: "2009-07-08",
    eb2_dof: "2009-08-15",
    eb3_fad: "2009-06-01",
    eb3_dof: "2010-02-01",
  },
  {
    month: "Jun 2020",
    eb1_fad: "2016-06-08",
    eb1_dof: "2017-03-15",
    eb2_fad: "2009-06-12",
    eb2_dof: "2009-07-01",
    eb3_fad: "2009-04-01",
    eb3_dof: "2010-02-01",
  },
  {
    month: "May 2020",
    eb1_fad: "2015-08-01",
    eb1_dof: "2017-03-15",
    eb2_fad: "2009-06-02",
    eb2_dof: "2009-07-01",
    eb3_fad: "2009-03-01",
    eb3_dof: "2010-02-01",
  },
  {
    month: "Apr 2020",
    eb1_fad: "2015-05-01",
    eb1_dof: "2017-03-15",
    eb2_fad: "2009-05-25",
    eb2_dof: "2009-07-01",
    eb3_fad: "2009-01-22",
    eb3_dof: "2010-02-01",
  },
  {
    month: "Mar 2020",
    eb1_fad: "2015-03-01",
    eb1_dof: "2017-03-15",
    eb2_fad: "2009-05-22",
    eb2_dof: "2009-07-01",
    eb3_fad: "2009-01-15",
    eb3_dof: "2010-02-01",
  },
  {
    month: "Feb 2020",
    eb1_fad: "2015-01-01",
    eb1_dof: "2017-03-15",
    eb2_fad: "2009-05-19",
    eb2_dof: "2009-07-01",
    eb3_fad: "2009-01-08",
    eb3_dof: "2010-02-01",
  },
  {
    month: "Jan 2020",
    eb1_fad: "2015-01-01",
    eb1_dof: "2017-03-15",
    eb2_fad: "2009-05-18",
    eb2_dof: "2009-07-01",
    eb3_fad: "2009-01-01",
    eb3_dof: "2010-02-01",
  },
  {
    month: "Dec 2019",
    eb1_fad: "2015-01-01",
    eb1_dof: "2017-03-15",
    eb2_fad: "2009-05-15",
    eb2_dof: "2009-07-01",
    eb3_fad: "2009-01-01",
    eb3_dof: "2010-02-01",
  },
  {
    month: "Nov 2019",
    eb1_fad: "2015-01-01",
    eb1_dof: "2017-03-15",
    eb2_fad: "2009-05-13",
    eb2_dof: "2009-07-01",
    eb3_fad: "2009-01-01",
    eb3_dof: "2010-02-01",
  },
  {
    month: "Oct 2019",
    eb1_fad: "2015-01-01",
    eb1_dof: "2017-03-15",
    eb2_fad: "2009-05-12",
    eb2_dof: "2009-07-01",
    eb3_fad: "2009-01-01",
    eb3_dof: "2010-02-01",
  },
];

export const BULLETIN_TRACKER_HISTORY: HistoricalBulletinRow[] = [
  ...HISTORICAL_BULLETINS,
  ...ARCHIVED_BULLETIN_TRACKER_HISTORY,
];

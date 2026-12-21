# December 21, 2026 USCIS I-485 data refresh

USCIS has published two newer I-485 datasets than the tracker’s prior active inputs. This update activates both while retaining the August inventory and FY2026 Q3 performance files for historical provenance.

## Official sources

- [USCIS Immigration and Citizenship Data library](https://www.uscis.gov/tools/reports-and-studies/immigration-and-citizenship-data)
- [October 5, 2026 India employment-based I-485 inventory workbook](https://www.uscis.gov/sites/default/files/document/data/eb_inventory_october_2026_v1.xlsx), listed by USCIS on October 26, 2026
- [FY2026 Q4 Form I-485 Quarterly Report workbook](https://www.uscis.gov/sites/default/files/document/data/i485_performance_data_fy2026_q4_v1.xlsx), listed by USCIS on December 16, 2026

The inventory is an India-specific pending queue snapshot. The quarterly performance report is a national operational signal for employment-based applications received at service centers; it is not an India priority-date inventory.

## Active India inventory

The extractor sums numeric monthly cells across `Available` and `Awaiting Availability` rows, keeps `D` cells as suppressed/unknown, excludes EW3 from EB-3, and keeps `Prior Years` separate from exact PD years.

| Category | Disclosed total | Suppressed cells | Largest active PD-year counts |
| --- | ---: | ---: | --- |
| EB-1 India | 19,140 | 5 | 2023: 11,425 |
| EB-2 India | 27,253 | 51 | 2013: 5,251; 2014: 20,637; 2015: 998 |
| EB-3 India | 15,180 | 61 | 2013: 1,684; 2014: 13,209; 2015: 155 |

These are disclosed lower bounds where USCIS suppresses cells. The model treats EB-1 PD-2023 and EB-2/EB-3 PD-2015 as partial filing years; suppressed values are never converted to zero or assigned to an invented year.

## Active national I-485 performance calibration

From the FY2026 Q4 workbook’s employment-based service-center `Total` row for July 1–September 30, 2026:

| Metric | FY2026 Q4 |
| --- | ---: |
| Received | 44,961 |
| Approved | 32,709 |
| Denied | 3,909 |
| Completed (approved + denied) | 36,618 |
| Pending | 274,071 |
| Pending / completed | 7.485 quarters |
| Derived operational lag floor | 23 months |

The lag floor is calculated as `ceil(pending / (approved + denied) × 3 months)`: `ceil(274,071 / 36,618 × 3) = 23`. The prior FY2026 Q3 calibration was 18 months from 268,408 pending and 45,236 completed cases, so the active national workload floor increased by five months. This is an operational workload assumption, not a measured India-specific adjudication time and not a guarantee of an individual case outcome.

## Forecast impact check

The active 500-path Monte Carlo run was inspected after the refresh. The application’s default selected target remains PD `2016-08-01`, with high spillover, a ban-through-2029 assumption, and low wastage. Under those settings, the base-case P50 outputs are:

| Category | FAD P50 | DoF P50 | GC P50 |
| --- | --- | --- | --- |
| EB-1 India | Already current for the selected target | Already current | Already current |
| EB-2 India | September 28, 2034 | March 8, 2033 | August 29, 2036 |
| EB-3 India | July 10, 2033 | October 30, 2031 | June 10, 2035 |

These dates are scenario outputs, not guarantees. The five-month increase in the national workload floor affects the modeled GC receipt timeline through `max(category lag, 23 months)`; queue depth remains driven first by the India-specific inventory, with I-140 approvals used only as the documented proxy beyond observed I-485 coverage. Because suppressed inventory cells are lower-bound unknowns, the refresh should not be interpreted as proving that the underlying queue became smaller.

The active application files are `data/i485_india_october_2026.json`, `data/eb_inventory_october_2026_v1.xlsx`, `data/i485_performance_fy2026_q4.json`, and `data/i485_performance_data_fy2026_q4_v1.xlsx`. The reusable extraction script is `scripts/extract-uscis-demand.py`.

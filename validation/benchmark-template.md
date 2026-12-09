# Engineering Benchmark Case Template

Copy this template to document a reproducible verification benchmark before running it against **TunnelApp**.

---

## Benchmark Identification

- **Benchmark ID:** `BM-XXX-00`
- **Module & Function:** `src/utils/<module>.ts` → `<functionName>`
- **Primary Engineering Reference:** *(Author, Year, Title, Equation/Table/Figure number)*
- **Prepared By / Date:** *(Name / YYYY-MM-DD)*

---

## 1. Reference Problem Statement

Briefly describe the physical tunnel geometry, rock mass conditions, and engineering objective of the benchmark case.

## 2. Input Parameters (Exact SI Units)

| Parameter | Symbol | Value | Units | Source / Basis |
| :--- | :--- | :--- | :--- | :--- |
| Tunnel Span / Diameter | $B$ | | `m` | |
| Overburden Depth | $H$ | | `m` | |
| Rock Unit Weight | $\gamma$ | | `kN/m³` | |
| Stress Ratio | $K_0$ | | `-` | |
| Intact UCS | $\sigma_{ci}$ | | `MPa` | |
| Classification Index (`RMR`/`Q`/`GSI`/`RQD`) | | | | |
| Additional Inputs | | | | |

## 3. Independent Reference Calculation (Hand / Literature Solution)

Show step-by-step intermediate equations and reference values obtained independently from the source publication or a hand calculation:

- Intermediate variable 1: `...`
- Intermediate variable 2: `...`
- **Reference Output(s):** `...`

## 4. Acceptance Tolerance

- **Metric / Zone Match Criteria:** *(e.g., $\le 1\%$ relative error or exact Rock Class / Category match)*
- **Known Scope / Simplification Notes:** *(Note if any documented app simplification applies, e.g., fixed $\sigma_{3n}=0.1$ or hardcoded $m_i=12$)*

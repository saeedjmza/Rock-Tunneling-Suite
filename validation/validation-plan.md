# Validation Plan (`TunnelApp 1.0`)

**Status:** Pending execution (**Not yet verified**)

This plan specifies recommended engineering benchmark tests to verify all calculation engines in `src/utils/*.ts`, file persistence, and cross-platform export integrity.

---

## 1. Benchmark Matrix (To Be Executed)

| Benchmark ID | Module & Function | Verification Focus | Reference Basis |
| :--- | :--- | :--- | :--- |
| `BM-RMR-01` | `src/utils/rmrCalculation.ts` (`ucsToRmrRating`, `rqdToRmrRating`, `spacingToRmrRating`, `getRockClass`) | Verify Table 1 discrete ratings and Rock Class I–V thresholds (`0, 20, 40, 60, 80, 100`) | Bieniawski (1989) Table 1 & Table 4 |
| `BM-RMR-02` | `src/utils/rmrCalculation.ts` (`calculateStandUpTime`) | Compare interpolated hours across the 5 built-in scenarios (`Class I–V`) against Bieniawski (1989) stand-up time chart | Bieniawski (1989) Stand-up Time Chart |
| `BM-Q-01` | `src/utils/qCalculation.ts` (`calculateQValue`, `qToEquivalentRmr`, `calculateQStandUpTime`) | Verify 6-parameter $Q$, $D_e = \text{Span}/ESR$, $S_{\max} = 2 \cdot ESR \cdot Q^{0.4}$, and boundary clamping (`[0.001, 1000]`) | Barton, Lien & Lunde (1974); Barton (2002) |
| `BM-Q-02` | `src/utils/qCalculation.ts` (`determineBartonCategory`, `getBartonSupportDetailed`) | Verify Category 1–9 transitions across $Q$ (`0.005` to `150`) and $D_e$ (`2 m` to `25 m`) against Grimstad & Barton (1993) chart | Grimstad & Barton (1993) Q-Support Chart |
| `BM-GSI-01` | `src/utils/gsiCalculation.ts` (`calculateHoekBrownParams`) | Independently verify $m_b, s, a, \sigma_{tm}, \sigma_{cm,\text{global}}, E_{rm}$ against Hoek et al. (2002) & Hoek & Diederichs (2006) — and document fixed $\sigma_{3n}=0.1$ deviation in $c, \phi$ | Hoek et al. (2002); Hoek & Diederichs (2006) |
| `BM-EXC-01` | `src/utils/excavabilityCalculation.ts` (`calculateFranklinExcavability`, `calculateWeaverRippability`) | Verify Franklin (1971) zone classification (`Dig`, `Rip`, `Blast`) and Weaver (1975) 6-parameter score summation | Franklin et al. (1971); Weaver (1975) |
| `BM-SUP-01` | `src/utils/supportCalculation.ts` (`calculateRussoSupport`, `calculateGsiSupport`, `calculateRqdSupport`) | Hand-check $I_C = \sigma_{cm}/\sigma_\theta$, $R_p/R_0$, $\sigma_{cm}/p_0$, and $H_p$ | Russo (2014); Hoek (2000); Deere et al. (1969) |
| `BM-RL-01` | `src/utils/rockLoadCalculation.ts` (`calculateTerzaghiRockLoad`, `calculateCordingRockLoad`, `calculateBartonRockLoad`, `calculateDeereRockLoad`) | Compare $H_p, P_v, P_h$ across all 9 Terzaghi classes (dry vs. wet $+15\%$) and Barton $P_{\text{roof}}$ | Terzaghi (1946) Table 6-8; Cording et al. (1971); Grimstad & Barton (1993) |
| `BM-RL-02` | `src/utils/rockLoadCalculation.ts` (`calculateKirschStresses`, `calculateHoekCriticalSupportPressure`) | Exact analytical check of $\sigma_{\theta,\text{roof}} = \sigma_v(3K_0-1)$, $\sigma_{\theta,\text{wall}} = \sigma_v(3-K_0)$, radial profile at $r/a = 1, 2, 4$, and verify impact of hardcoded $m_i=12, D=0$ | Kirsch (1898); Hoek (1999) |
| `BM-SYNC-01` | `src/utils/waterConditions.ts`, `src/utils/consistencyValidation.ts` | Verify 5-state groundwater mapping and Warning/Critical threshold triggers for RMR–GSI–Q conflicts | Internal Consistency Spec |
| `BM-IO-01` | `src/utils/scenarioStorage.ts`, `src/utils/docxExport.ts`, `src/utils/pdfExport.ts` | Round-trip `*.stemd` export/import test and A4 `.pdf`/`.docx`/`.md` export check on Windows EXE and Android APK | Software QA Spec |

---

## 2. Recommended Tolerance Criteria

| Category | Target Acceptance Criterion |
| :--- | :--- |
| **Closed-form Analytical Formulas** (`Q`, `Kirsch`, `Hoek-Brown` $m_b, s, a, E_{rm}$, `Deere`, `Cording`) | Relative error $\le 1.0\%$ (or rounding precision of displayed decimal places) |
| **Digitized Chart Curves** (`Bieniawski` Stand-up Time, `Franklin` Curves A/B, `Barton` Category boundaries) | Matches published zone/category away from boundaries; within published chart reading scatter inside zones |
| **Heuristic / Parametric Approximations** (`Q Stand-up Time`, `GSI SE`, `Isaksson` `q/SD/DRI`) | Monotonic trend consistency and boundary clamping within declared min/max bounds |

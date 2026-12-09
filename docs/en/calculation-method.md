# Engineering Calculation Methodology (English)

This document traces every engineering calculation implemented in **TunnelApp 1.0** directly to its source-code module and function, states the implemented equations and constants, documents assumptions and software simplifications, and lists only references verified against the codebase.

> **Verification Policy:** No equation or standard is listed here unless directly observed in `src/utils/*.ts`. Where an implementation uses digitized curve anchors, heuristic scaling, or hardcoded defaults, those details are explicitly disclosed.

---

## 1. Bieniawski (1989) RMR & Stand-up Time

**Source Module:** [`src/utils/rmrCalculation.ts`](../../src/utils/rmrCalculation.ts)  
**Primary Reference Cited:** Bieniawski, Z. T. (1989), *Engineering Rock Mass Classifications*.

### 1.1 Sub-Parameter Ratings
- **`ucsToRmrRating(ucsMPa)`** & **`rmrRatingToUcs(rating)`**: Maps intact uniaxial compressive strength $\sigma_c$ (`MPa`) to Bieniawski Table 1 ratings (`0, 1, 2, 4, 7, 12, 15`):
  - $> 250 \rightarrow 15$; $100\text{–}250 \rightarrow 12$; $50\text{–}100 \rightarrow 7$; $25\text{–}50 \rightarrow 4$; $5\text{–}25 \rightarrow 2$; $1\text{–}5 \rightarrow 1$; $< 1 \rightarrow 0$.
- **`rqdToRmrRating(rqdPercent)`** & **`rmrRatingToRqd(rating)`**:
  - $90\text{–}100\% \rightarrow 20$; $75\text{–}90\% \rightarrow 17$; $50\text{–}75\% \rightarrow 13$; $25\text{–}50\% \rightarrow 8$; $< 25\% \rightarrow 3$.
- **`spacingToRmrRating(spacingMeters)`** & **`rmrRatingToSpacing(rating)`**:
  - $> 2.0\text{ m} \rightarrow 20$; $0.6\text{–}2.0\text{ m} \rightarrow 15$; $0.2\text{–}0.6\text{ m} \rightarrow 10$; $0.06\text{–}0.2\text{ m} \rightarrow 8$; $< 0.06\text{ m} \rightarrow 5$.
- **`getRockClass(rmr)`**: Maps clamped `RMR` (`0–100`) to `ROCK_CLASSES`:
  - Class I (`81–100`, Very Good, $c > 400\text{ kPa}, \phi > 45^\circ$)
  - Class II (`61–80`, Good, $c = 300\text{–}400\text{ kPa}, \phi = 35^\circ\text{–}45^\circ$)
  - Class III (`41–60`, Fair, $c = 200\text{–}300\text{ kPa}, \phi = 25^\circ\text{–}35^\circ$)
  - Class IV (`21–40`, Poor, $c = 100\text{–}200\text{ kPa}, \phi = 15^\circ\text{–}25^\circ$)
  - Class V (`0–20`, Very Poor, $c < 100\text{ kPa}, \phi < 15^\circ$)

### 1.2 Stand-up Time Interpolation (`calculateStandUpTime(spanMeters, rmrValue)`)
- **Inputs:** `spanMeters` (clamped `[0.2, 25] m`), `rmrValue` (clamped `[0, 100]`).
- **Implemented Method:**
  - Uses six digitized anchor pairs (`RMR_ANCHORS`, `RMR = 0, 20, 40, 60, 80, 100`) representing Bieniawski's upper collapse envelope (`UPPER_ENVELOPE_POINTS`) and lower self-supporting limit (`LOWER_ENVELOPE_POINTS`):
    - `RMR = 0`: Upper `(0.15 m, 0.05 h)`, Lower `(0.15 m, 0.01 h)`
    - `RMR = 20`: Upper `(3.2 m, 0.20 h)`, Lower `(0.4 m, 0.10 h)`
    - `RMR = 40`: Upper `(7.5 m, 1.8 h)`, Lower `(1.5 m, 1.5 h)`
    - `RMR = 60`: Upper `(12.5 m, 45 h)`, Lower `(4.5 m, 22 h)`
    - `RMR = 80`: Upper `(18.0 m, 1400 h)`, Lower `(9.0 m, 650 h)`
    - `RMR = 100`: Upper `(24.0 m, 35000 h)`, Lower `(16.0 m, 15000 h)`
  - Computes interpolated upper/lower allowable spans and log-hours for the given `RMR` via linear interpolation on $\log_{10}(\text{hours})$.
  - If `span > maxAllowableSpan * 1.05`: returns `0.001` hours (`impossible` status).
  - If `span >= minSelfSupportingSpan`: linearly interpolates $\log_{10}(t)$ between `(minSelfSupportingSpan, lowerHours)` and `(maxAllowableSpan, upperHours)`.
  - If `span < minSelfSupportingSpan`: computes `ratio = (minSelfSupportingSpan - span) / max(0.5, minSelfSupportingSpan)` and extrapolates $\log_{10}(t) = \log_{10}(\text{lowerHours}) + \text{ratio} \cdot 1.6$.
- **Outputs:** `standUpTimeHours`, `standUpTimeSeconds`, formatted time strings (`formattedTimeFa`, `formattedTimeEn`), `maxAllowableSpan`, `minSelfSupportingSpan`, `rockClass`, `status` (`safe`, `warning`, `critical`, `impossible`), and `supportRecommendation` (Bieniawski 1989 Table 4).
- **Assumptions & Scope (`RMR_SUPPORT_VALIDITY_NOTE`):** Bieniawski Table 4 support guidelines explicitly apply to **horseshoe-shaped tunnels with 10 m span, vertical stress $\sigma_v < 25\text{ MPa}$, constructed by drill & blast**.

---

## 2. Barton Q-System, Correlations, Support & Stand-up Time

**Source Module:** [`src/utils/qCalculation.ts`](../../src/utils/qCalculation.ts)  
**Primary References Cited:** Barton, Lien & Lunde (1974); Grimstad & Barton (1993); Barton (2002).

### 2.1 Q-Index & Equivalent Dimension
- **`calculateQValue(params)`**:
  $$Q = \left(\frac{RQD}{J_n}\right) \cdot \left(\frac{J_r}{J_a}\right) \cdot \left(\frac{J_w}{SRF}\right)$$
  with $RQD \in [10, 100]$, $J_n \ge 0.5$, $J_r \ge 0.5$, $J_a \ge 0.75$, $J_w \ge 0.05$, $SRF \ge 0.5$, and final $Q$ clamped to $[0.001, 1000]$.
- **`getQClass(q)`**: Maps $Q$ across 9 classes (`Exceptionally Good` $Q \ge 400$ down to `Exceptionally Poor` $Q < 0.01$).
- **Cross-System Correlations:**
  - `qToEquivalentRmr(q)`:
    - Bieniawski (1976): $RMR = \text{round}(9 \ln(Q) + 44)$
    - Barton (2002): $RMR = \text{round}(15 \log_{10}(Q) + 50)$
  - `rmrToEquivalentQ(rmr)`: $Q = \exp((RMR - 44)/9)$, clamped $[0.001, 1000]$.
- **Unsupported Span & Stability (`calculateQStandUpTime`):**
  - Equivalent dimension: $D_e = \text{Span} / ESR$ (with `span` clamped `[0.5, 25] m`, `esr` clamped `[0.5, 5.0]`).
  - Maximum unsupported equivalent dimension: $D_{e,\max} = 2 Q^{0.4}$.
  - Maximum unsupported span: $S_{\max} = 2 \cdot ESR \cdot Q^{0.4}$.
  - Stability ratio: $SR = S_{\max} / \text{Span}$.

### 2.2 Q Stand-up Time Approximation (`calculateQStandUpTime`)
- **Simplification Notice:** Because Barton's classical Q-System chart defines unsupported excavation bounds rather than a direct closed-form stand-up time equation, the function implements an empirical calibration:
  - If $\text{Span} > 1.25 S_{\max}$: `standUpTimeHours = 0.002`, status `'impossible'`.
  - If $\text{Span} > S_{\max}$: `standUpTimeHours = max(0.01, 0.5 / (Span / Smax)^4)`, status `'critical'`.
  - If $\text{Span} \le S_{\max}$:
    $$\log_{10}(t_{\text{hours}}) = 3.2 \log_{10}(Q) - 2.8 \log_{10}(D_e) + 2.2$$
    clamped between `0.05` and `438000` hours (~50 years).

### 2.3 Quantified Barton Support Chart (`determineBartonCategory`, `extractExactQSupportParameters`, `getBartonSupportDetailed`)
- Uses log-linear diagonal boundary checks $c = \log_{10}(D_e) - 0.40 \log_{10}(Q)$:
  - Category 1 (`Unsupported`): $c \le 0.52$ (if $Q \ge 0.1$)
  - Category 2 (`Spot Bolting, sb`): $0.52 < c \le 0.67$ (for $Q > 4$ and $D_e \le 12$)
  - Category 3 (`Systematic Bolting, B`): $c \le 1.16$ and $Q \ge 4$
  - Category 4 (`Sfr E700 + B`, 6–9 cm): $c \le 1.44$
  - Category 5 (`Sfr E700 + B`, 9–12 cm): $c \le 1.72$
  - Category 6 (`Sfr E1000 + B + RRS-A`, 12–15 cm): $c \le 2.15$
  - Category 7 (`Sfr E1000 + B + RRS-B`, >15 cm): above $c = 2.15$ and $D_e \le D_{e,\text{top}}(Q)$ where $\log_{10} D_{e,\text{top}} = 1.98 + 0.35 \log_{10}(Q)$
  - Category 8 (`Sfr E1000 + B + RRS-C`, >25 cm): $Q \ge 0.01$ and $D_e \le D_{e,\text{top}}$
  - Category 9 (`Special Evaluation / CCA`): $Q < 0.01$ or $D_e > D_{e,\text{top}}$
- Roof bolt length in `qCalculation.ts`: $L = \max(1.5, 2 + 0.15 \cdot (\text{Span}/ESR))$ (`m`). Wall bolt length: $L_{\text{wall}} = 2 + 0.10 D_e$.

---

## 3. GSI & Generalized Hoek–Brown Criteria

**Source Module:** [`src/utils/gsiCalculation.ts`](../../src/utils/gsiCalculation.ts)  
**Primary References Cited:** Hoek (1994); Hoek & Marinos (2000); Marinos & Hoek (2001) (Flysch Classes A–H); Hoek, Carranza-Torres & Corkum (2002); Hoek & Diederichs (2006).

### 3.1 GSI Determination & Cross-Correlations
- `GSI_MATRIX` (`getGsiFromMatrix`): 6 structural categories × 5 joint surface conditions (`Very Good` to `Very Poor`, returning central GSI + `[min, max]` range or `null` for invalid combinations).
- `FLYSCH_CLASSES` (`A`–`H`): Marinos & Hoek Flysch classification presets.
- `rmrToGsi(rmr)` = `clamp(rmr - 5, 5, 100)`; `gsiToRmr(gsi)` = `clamp(gsi + 5, 0, 100)`; `gsiToQPrime(gsi)` = $\exp((GSI - 44)/9)$.

### 3.2 Hoek–Brown Rock Mass Parameters (`calculateHoekBrownParams(gsi, sigmaCiMPa, mi, dFactor, eiGPa)`)
- **Inputs:** `gsi` (`5–100`), `sigmaCiMPa` (`MPa`, $\ge 1$), `mi` (`1–50`), `dFactor` ($D \in [0, 1]$), optional intact modulus `eiGPa` (defaults to `400 * sigmaCiMPa / 1000` GPa if omitted).
- **Equations (Hoek et al., 2002):**
  $$m_b = m_i \exp\left(\frac{GSI - 100}{28 - 14 D}\right)$$
  $$s = \exp\left(\frac{GSI - 100}{9 - 3 D}\right)$$
  $$a = \frac{1}{2} + \frac{1}{6}\left(e^{-GSI/15} - e^{-20/3}\right)$$
  - Uniaxial rock mass compressive strength (using $\sigma_{3}=0$ limit in failure criterion; note `sigmaCmMPa` in `gsiCalculation.ts:535–536` evaluates `sigmaCi * s^a` for `sigmaCmSimple` and also computes the closed-form global rock mass strength `sigmaCmGlobal` from Hoek et al. 2002 Eq. 5):
    $$\sigma_{cm,\text{global}} = \sigma_{ci} \cdot \frac{(m_b + 4s - a(m_b - 8s)) \cdot (m_b/4 + s)^{a - 1}}{2(1+a)(2+a)}$$
  - Rock mass tensile strength: $\sigma_{tm} = -s \sigma_{ci} / m_b$.
  - Rock mass deformation modulus (Hoek & Diederichs, 2006):
    $$E_{rm} = E_i \left(0.02 + \frac{1 - D/2}{1 + \exp\left(\frac{60 + 15D - GSI}{11}\right)}\right)$$
- **Important Simplification (Equivalent Mohr–Coulomb `c` & `φ`):**
  In lines `556–571` of `src/utils/gsiCalculation.ts`, `calculateHoekBrownParams` sets a **fixed normalized confining stress** $\sigma_{3n} = 0.1$ (`const sigma3n = 0.1; const term1 = 6 * a * mb * Math.pow(s + mb * sigma3n, a - 1); ...`) rather than computing tunnel-depth-dependent $\sigma'_{3,\max} / \sigma'_{cm} = 0.47 (\sigma'_{cm} / (\gamma H))^{-0.94}$. Values of `cohesionMPa` and `frictionAngleDeg` from this module must therefore be treated as fixed-stress indicative estimates.

---

## 4. Excavability & Rippability Assessment

**Source Module:** [`src/utils/excavabilityCalculation.ts`](../../src/utils/excavabilityCalculation.ts)

### 4.1 Franklin, Broch & Walton (1971) (`calculateFranklinExcavability(fractureSpacingIf, pointLoadIs50)`)
- **Inputs:** Discontinuity spacing $I_f$ (`m`, clamped `[0.01, 5.0]`), Point Load Index $I_{s(50)}$ (`MPa`, clamped `[0.03, 15.0]`).
- **Equations:**
  - $\text{UCS}_{\text{est}} \approx 24 \cdot I_{s(50)}$ (`MPa`)
  - $I_{ex} = I_{s(50)} \cdot I_f$ (`MPa·m`)
  - Digitized log-log boundary curves `FRANKLIN_CURVE_A_POINTS` (*Dig* vs. *Rip*), `FRANKLIN_CURVE_B_POINTS` (*Rip* vs. *Blast to Loosen*), and Line C (`getLineCMaxIf(is50)`: $I_f = 0.65 / I_{s(50)}^{0.12}$ separating *Blast to Loosen* vs. *Blast to Fracture*).

### 4.2 GSI & Mechanized Excavability (`calculateGsiExcavability(gsi, ucsMPa)`)
- **Framing Reference:** Hoek & Karzulovic (2000) concepts.
- **Equations Implemented:**
  - $s = \exp((GSI - 100)/9)$, $a = \frac{1}{2} + \frac{1}{6}(e^{-GSI/15} - e^{-20/3})$, $\sigma_{cm} = \sigma_c s^a$.
  - **Software Heuristic Notice:** Specific energy `SE` is computed via an empirical code formula:
    $$\text{SE} = 0.4 + 0.05 \sigma_{cm} + 0.002 \cdot \sigma_c^{1.2}\quad (\text{MJ/m}^3)$$
    and TBM/Roadheader feasibility categories threshold $\sigma_{cm}$ and $\sigma_c$ (`< 15`, `15–40`, `40–75`, `> 75 MPa`).

### 4.3 Drilling & Blasting (`calculateIsakssonExcavability(ucsMPa, fractureSpacingIf, spanMeters, rockDensity)`)
- **Framing Reference:** Isaksson (2002) drillability & blastability concepts.
- **Equations Implemented (Parametric Approximation Notice):**
  - Volumetric joint count approximation: $J_v = 3 / I_f$
  - Specific charge: $q = \text{clamp}(0.35 + 0.0055\,\text{UCS} + 0.06 \min(J_v, 15) + 0.15\rho - 0.03 B,\; 0.35,\; 2.8)$ (`kg/m³`)
  - Specific drilling: $SD = \text{clamp}(0.4 + 0.6 q + 0.002\,\text{UCS},\; 0.5,\; 3.5)$ (`m/m³`)
  - Drilling Rate Index (`DRI` estimate): $DRI = \text{clamp}(92 - 0.38\,\text{UCS} + 1.5 I_f \cdot 5,\; 15,\; 95)$
  - These equations are parametric approximations written for comparative UI output, not verbatim NTNU/SINTEF laboratory DRI test regressions.

### 4.4 Weaver (1975) Rippability Rating Chart (`calculateWeaverRippability(input)`)
- **Inputs:** Seismic velocity $V_p$ (`km/s`), UCS (`MPa`), weathering grade (`1–5`), joint spacing (`m`), continuity (`3` presets), gouge (`3` presets).
- **Method:** Sums 6 weighted ratings (`Vp` `0–26`, hardness `0–10`, weathering `0–9`, joint spacing `5–30`, continuity `0–15`, gouge `0–10`; total `5–100`) mapped to Classes I (`91–100`, Extremely Hard / Blasting) through V (`0–25`, Very Good / Easy Ripping) and Caterpillar tractor classes (`D7`–`D11`).

---

## 5. Empirical Support Design Methods

**Source Modules:** [`src/utils/supportCalculation.ts`](../../src/utils/supportCalculation.ts), `src/utils/rmrCalculation.ts`, `src/utils/qCalculation.ts`.

### 5.1 Deere et al. (1969) / Merritt (1972) RQD Support (`calculateRqdSupport(rqd, span)`)
- **Equations:** Uses fixed assumed $\gamma = 25\text{ kN/m}^3$:
  $$H_p = \frac{100 - RQD}{100} \cdot B\quad (\text{m}),\qquad P_v = 25 \cdot H_p\quad (\text{kN/m}^2)$$
  and assigns Grades `A` (`RQD >= 90`) to `E` (`RQD < 25`).

### 5.2 Russo (1998 / 2014 Multiple Graph) (`calculateRussoSupport(...)`)
- **Note on References:** Top header cites Russo (1998), while the function docstring cites Russo (2014), *Tunnelling and Underground Space Technology*, Vol. 41, pp. 74–81.
- **Inputs:** `gsi`, `span` (`m`), `depth` (`m`), `ucs` (`MPa`), `unitWeight` ($\gamma$, `kN/m³`), `kRatio` ($K_0$), `brittlenessIndexIf` ($I_f = \sigma_c / \sigma_t$, default `10`).
- **Equations Implemented:**
  - $s = \exp((GSI - 100)/9)$ *(assumes undisturbed $D = 0$)*, $a = 0.5 + (e^{-GSI/15} - e^{-20/3})/6$, $JP = s^a$, $\sigma_{cm} = \sigma_c \cdot JP$.
  - $\sigma_v = \gamma H / 1000$, tangential stress $\sigma_\theta = \sigma_v \cdot \max(3 - K_0, 3 K_0 - 1)$ (`MPa`).
  - Competency Index: $I_C = \sigma_{cm} / \sigma_\theta$.
  - Simplified face extrusion: $\delta_0 = \min(5.0, 0.006 \cdot I_C^{-1.45})$ (`%` / normalized deformation).
  - Simplified plastic radius ratio: $R_p / R_0 = I_C < 1.0 ? \max(1.0, 0.99 \cdot I_C^{-0.44}) : 1.0$.
  - Maps $(GSI, I_C, I_f)$ to Section Types `A`, `B`, `C1`–`C4`, `D`, `E`, `F`, Hazard Codes `H1`–`H4`, and Mitigation measures `Ma1`–`Ma8`, `Mb1`–`Mb8`.

### 5.3 Hoek / GSI Squeezing Demand (`calculateGsiSupport(gsi, span, depth, ucs, unitWeight)`)
- **References Cited:** Hoek, Kaiser & Bawden (1995); Hoek (2000); Hoek & Marinos (2000).
- **Equations:** $p_0 = \gamma H / 1000$, $s = \exp((GSI-100)/9)$, $\sigma_{cm} = \sigma_c s^a$, ratio $= \sigma_{cm}/p_0$, approximate strain $\varepsilon(\%) = \text{clamp}(0.15 / \max(0.1, \sigma_{cm}/p_0), 0.1, 15)$, and indicative support pressure $P_i \in \{0.05, 0.12, 0.25, 0.45\} \cdot p_0$ based on ratio thresholds (`> 2.0`, `> 1.0`, `> 0.4`, `<= 0.4`).

---

## 6. Rock Load & Boundary Stress Calculations

**Source Module:** [`src/utils/rockLoadCalculation.ts`](../../src/utils/rockLoadCalculation.ts)

1. **Terzaghi (1946) Table 6-8 (`calculateTerzaghiRockLoad`):**
   - Inputs: `span` ($B$, `m`), `height` ($H_t$, `m`), `unitWeight` ($\gamma$, `kN/m³`), `conditionCode` (`1–9`), `groundwaterCondition` (applies $+15\%$ multiplier to $H_p$ if `wet` / `dripping` / `flowing` in code).
   - Evaluates $H_{p,\min}, H_{p,\max}, H_{p,\text{avg}}$, vertical load $p_v = H_p \gamma$ (`kPa`), and lateral pressure $p_h = K_h p_v$ using condition-specific $K_h$ (`0` to `0.55`).
2. **Cording et al. (1971) (`calculateCordingRockLoad`):**
   - $H_{p,\text{crown}} = 0.3 B$, $P_{\text{crown}} = \gamma H_{p,\text{crown}}$, $L_{\text{crown}} = 0.33 B$.
   - Wall load $H_{p,\text{wall}} = 0.15 H_t$ if $RQD \le 75\%$ else `0`.
3. **Barton et al. (1980) & Grimstad & Barton (1993) (`calculateBartonRockLoad`):**
   - Roof pressure (`MPa`): $P_{\text{roof}} = \frac{2 \sqrt{J_n} \, Q^{-1/3}}{3 J_r}$ (if `jn === 0` or general fallback notes $0.2/J_r \cdot Q^{-1/3}$ when $J_n = 9$).
   - Equivalent height: $H_{p,\text{eq}} = (P_{\text{roof}} \cdot 1000) / \gamma$.
   - Wall quality scaling: $Q_{\text{wall}} = 5Q$ ($Q > 10$), $2.5Q$ ($0.1 \le Q \le 10$), or $Q$ ($Q < 0.1$).
   - Bolt length formula in this module: `boltLengthL = (2 + 0.15 * span) / esr` *(note difference vs. `qCalculation.ts`: `2 + 0.15 * (span / esr)`)*.
4. **Hoek (1999) Critical Support Pressure (`calculateHoekCriticalSupportPressure`):**
   - $P_0 = ((1 + K_0)/2)\sigma_v$ (`MPa`), $k_p = (1 + \sin\phi)/(1 - \sin\phi)$, $P_{cr} = (2 P_0 - \sigma_{cm})/(1 + k_p)$.
   - **Hardcoded Parameter Notice:** Internally calls `calculateHoekBrownParams(gsi, ucs, 12, 0.0)` with fixed $m_i = 12$ and $D = 0.0$.
   - Plastic radius at $P_i = 0$ uses Salençon/Kastner hydrostatic expression.
5. **Kirsch (1898) Elastic Stress Distribution (`calculateKirschStresses`):**
   - $\sigma_v = \gamma H / 1000$, $\sigma_h = K_0 \sigma_v$.
   - Crown/invert tangential stress: $\sigma_{\theta,\text{roof}} = 3\sigma_h - \sigma_v = \sigma_v(3K_0 - 1)$.
   - Sidewall tangential stress: $\sigma_{\theta,\text{wall}} = 3\sigma_v - \sigma_h = \sigma_v(3 - K_0)$.
   - Radial distribution across `r/a = 1.0..4.0` using Kirsch radial & tangential stress equations at $\theta = 90^\circ$ (roof) and $\theta = 0^\circ$ (wall).
6. **Deere et al. (1970) (`calculateDeereRockLoad`):**
   - $H_p = ((100 - RQD)/100) B$, $P_v = \gamma H_p$.

---

## 7. Unified Groundwater & Consistency Validation

- **Unified Water Mapping (`src/utils/waterConditions.ts`):**
  - `dry`: $RMR_{gw} = 15$, $J_w = 1.0$
  - `damp`: $RMR_{gw} = 10$, $J_w = 0.66$
  - `wet`: $RMR_{gw} = 7$, $J_w = 0.5$
  - `dripping`: $RMR_{gw} = 4$, $J_w = 0.33$
  - `flowing`: $RMR_{gw} = 0$, $J_w = 0.1$
- **Consistency Validation (`src/utils/consistencyValidation.ts`):**
  - RMR vs. GSI: Warning if $|RMR - GSI| \ge 20$; Critical if $\ge 30$.
  - RMR vs. Q: Warning if $|RMR - RMR_{\text{eq}}(Q)| \ge 22$; Critical if $\ge 35$.
  - GSI vs. Q (when RMR vs. Q not already flagged): Warning if $|GSI - GSI_{\text{eq}}(Q)| \ge 25$; Critical if $\ge 35$.

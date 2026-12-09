# Limitations, Assumptions & Engineering Disclaimers (English)

Users and reviewers must carefully review the following engineering scope boundaries, code-level simplifications, and technical limitations before applying **TunnelApp 1.0** outputs to engineering work.

---

## 1. Fundamental Engineering Scope Limitations

1. **Empirical & Preliminary Design Only:**
   - All calculations implement empirical rock mass classification systems (`RMR89`, `Q-System`, `GSI`) and classical closed-form/heuristic load models (`Terzaghi`, `Cording`, `Deere`, `Kirsch`, `Hoek 1999`, `Russo`, `Weaver`, `Franklin`).
   - Results are strictly for **preliminary design, scoping, sensitivity analysis, and educational reference**—never for final construction drawings without site-specific laboratory/in-situ verification and numerical modeling.
2. **2D Circular / Horseshoe Idealizations:**
   - Kirsch stress and Hoek critical support pressure assume an idealized **circular excavation** in an **isotropic, homogeneous elastic/elastoplastic continuum** under principal in-situ stresses aligned vertically and horizontally ($\sigma_v, \sigma_h = K_0 \sigma_v$).
   - Bieniawski Table 4 support prescriptions explicitly assume a **10 m span horseshoe tunnel, $\sigma_v < 25\text{ MPa}$, and drill-and-blast excavation**.
3. **Unmodeled Geotechnical Phenomena:**
   - Explicit 3D structural wedge/block stability (kinematic block theory / Unwedge) is **not** modeled.
   - Anisotropic rock behavior (foliation, steeply dipping bedding, fault gouge shear zones at tunnel scale) is not explicitly modeled outside qualitative matrix descriptions.
   - Time-dependent creep, swelling mineral expansion mechanics (beyond Q `Ja`/`SRF` and Russo qualitative flags), and seismic/dynamic blast vibration loading are **not** modeled.
   - Coupled groundwater hydro-mechanical seepage pressures (effective stress vs. pore pressure transients) are simplified to static rating penalties ($RMR_{gw}, J_w$, and Terzaghi wet $+15\%$ load adjustment).

---

## 2. Verified Code-Level Simplifications & Discrepancies

The following behaviors were directly observed in `src/utils/*.ts` and must be kept in mind when interpreting results:

| Area | Location | Observed Simplification / Discrepancy | Practical Impact |
| :--- | :--- | :--- | :--- |
| **Hoek–Brown Equivalent `c, φ`** | `src/utils/gsiCalculation.ts:556–571` | Uses a fixed normalized confining stress $\sigma_{3n} = 0.1$ instead of depth-dependent $\sigma'_{3,\max}/\sigma'_{cm} = 0.47(\sigma'_{cm}/(\gamma H))^{-0.94}$. | Equivalent $c$ and $\phi$ do not vary with overburden depth $H$ in the Classification tab. |
| **Hoek Critical Pressure (`m_i`, `D`)** | `src/utils/rockLoadCalculation.ts` (`calculateHoekCriticalSupportPressure`) | Calls `calculateHoekBrownParams(gsi, ucs, 12, 0.0)` with hardcoded $m_i = 12$ and $D = 0.0$, ignoring user-selected `mi` and `dFactor`. | Critical pressure $P_{cr}$ reflects a generic $m_i=12$ undisturbed rock mass rather than user `mi`/`D`. |
| **Q Bolt Length Formulation** | `src/utils/qCalculation.ts` vs `src/utils/rockLoadCalculation.ts` | `qCalculation.ts` calculates $L = 2 + 0.15 \cdot (\text{Span}/ESR)$; `rockLoadCalculation.ts` calculates `(2 + 0.15 * span) / esr`. | When $ESR \neq 1.0$, bolt length `L` differs between the Support tab and the Rock Load tab. |
| **Barton Q Stand-up Time** | `src/utils/qCalculation.ts:1165–1200` | Classical Q-System does not specify a universal closed-form hours-to-collapse formula; the app uses a software-calibrated log-power equation inside/above $S_{\max}$. | Treat Q stand-up duration as an approximate indicator only; rely primarily on $S_{\max}$ and Stability Ratio. |
| **GSI & Isaksson Excavability** | `src/utils/excavabilityCalculation.ts` | Specific energy `SE` (`0.4 + 0.05*sigmaCm + 0.002*UCS^1.2`) and `Isaksson` `q`, `SD`, `DRI` equations are empirical software approximations rather than full laboratory NTNU/Langefors test models. | Use Franklin (1971) and Weaver (1975) for primary empirical classification and verify blast design independently. |
| **RQD Support Unit Weight** | `src/utils/supportCalculation.ts` (`calculateRqdSupport`) | Uses fixed $\gamma = 25\text{ kN/m}^3$ rather than user unit weight $\gamma$ (unlike `calculateDeereRockLoad` in `rockLoadCalculation.ts`, which uses user `unitWeight`). | Slight difference in $P_v$ between the Support tab (`RQD`) and Rock Load tab (`Deere`) if $\gamma \neq 25$. |
| **Russo Support Disturbance** | `src/utils/supportCalculation.ts` (`calculateRussoSupport`) | Uses $s = \exp((GSI-100)/9)$ ($D=0$ fixed) and simplified closed-form correlations for $\delta_0$ and $R_p/R_0$. | Blasting disturbance $D > 0$ is not reflected in Russo's $I_C$. |

---

## 3. Software, Build & Export Limitations

1. **No Automated Test Suite Yet:**
   - Currently `npm run lint` performs static TypeScript compilation checking (`tsc --noEmit`). Unit tests and automated engineering benchmark regression tests have not yet been implemented (`Not verified`).
2. **PDF Export Rendering (`src/utils/pdfExport.ts`):**
   - Primary PDF export renders the styled A4 `OfficialDocumentView` via `html2canvas-pro` rasterization into `jsPDF` (ensuring full Persian RTL typography). Text inside this primary PDF is image-based rather than selectable vector text.
   - If canvas capture fails, the fallback `createStructuredNativePdfDoc` outputs vector text **in English only** because built-in `jsPDF` Helvetica lacks Persian/Arabic glyph shaping.
3. **Browser `localStorage` Volatility:**
   - If run inside an ordinary web browser (rather than the Portable Windows EXE with `TunnelappData\`), clearing browser site data deletes locally saved scenarios unless backed up as `*.stemd` files.
4. **Windows SmartScreen & Legacy Electron Files:**
   - `Tunnelapp1.0-Portable.exe` is unsigned (no paid Authenticode certificate), so Windows SmartScreen may display an "Unknown publisher" prompt on first launch.
   - Unused legacy `electron/` and `electron-builder.json` files remain in the repository from earlier packaging trials; active builds use the native WebView2 launcher (`scripts/TunnelappLauncher.cs`).

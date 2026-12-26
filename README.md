# TunnelApp 1.0 — Geomechanical Tunnel Design & Empirical Classification Suite

[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](./CHANGELOG.md)
[![Platform](https://img.shields.io/badge/platform-Web%20%7C%20Windows%20EXE%20%7C%20Android%20APK-teal.svg)](#-downloads--releases)
[![Languages](https://img.shields.io/badge/UI-English%20(LTR)%20%7C%20Persian%20(RTL)-amber.svg)](#-key-features)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](./LICENSE)

> **Language:** English | [فارسی (Persian README)](./README_FA.md)

**TunnelApp 1.0** (*Tunnel Classification & Design Based on Empirical Relationships*) is an offline-capable, bilingual (English / Persian) geotechnical and rock engineering workbench for preliminary tunnel rock mass classification, excavability assessment, stand-up time estimation, empirical support design, rock load & boundary stress evaluation, and structured engineering reporting.

> **Engineering Notice:** This software implements classical empirical and simplified analytical rock mechanics methods intended strictly for **preliminary design, academic instruction, and comparative engineering studies**. It is **not** a substitute for site-specific geotechnical investigation, 2D/3D numerical modeling (FEM/FDM/DEM), or final structural design verification by a licensed geotechnical engineer. Software verification and benchmark validation against textbook cases are currently in progress (see [`validation/`](./validation/README.md)).

---

## Table of Contents

- [Project Purpose & Intended Users](#project-purpose--intended-users)
- [Key Features](#key-features)
- [Screenshots](#screenshots)
- [Architecture & Offline Capability](#architecture--offline-capability)
- [Installation & Running the Application](#installation--running-the-application)
- [Basic Workflow](#basic-workflow)
- [Implemented Calculation Methods & Engineering References](#implemented-calculation-methods--engineering-references)
- [Supported Input & Output Parameters](#supported-input--output-parameters)
- [Known Limitations & Simplifications](#known-limitations--simplifications)
- [Verification & Validation Status](#verification--validation-status)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)
- [Downloads & Releases](#downloads--releases)
- [Bug Reporting & Contact](#bug-reporting--contact)

---

## Project Purpose & Intended Users

Geotechnical and tunneling engineers frequently iterate across multiple empirical classification systems (RMR, Q, GSI) and load/support guidelines during feasibility and preliminary design stages, often in field offices or underground construction sites without reliable internet access.

**TunnelApp 1.0** consolidates these empirical workflows into a single synchronized workspace with bilingual Persian/English terminology, cross-method consistency checks, portable `*.stemd` scenario files, and exportable engineering reports.

**Intended Users:**
- Tunneling & underground space geotechnical engineers (feasibility and preliminary design phases)
- Rock mechanics researchers, university lecturers, and graduate/undergraduate engineering students
- Site geologists and engineering supervisors reviewing rock mass quality and primary support categories

---

## Key Features

All features listed below have been directly verified in the application source code (`src/`):

1. **Interactive Engineering Workbench (`src/components/workbench/InteractiveGuiWorkbench.tsx`)**
   - Unified parameter control across geometry (`Span`, `Height`, `Depth`), rock mass (`RMR`, `Q`, `GSI`, `RQD`, `UCS`, `Is50`, `mi`, `D`), discontinuities (`Jn`, `Jr`, `Ja`, `SRF`, `Spacing`), and unit weight / stress ratio (`γ`, `K0`).
   - Real-time cross-method summary cards and quick navigation across all engineering modules.
2. **Rock Mass Classification Hub (`src/components/classification/`)**
   - **Bieniawski RMR89:** 6-parameter rating wizard (UCS, RQD, discontinuity spacing, discontinuity condition sub-ratings, groundwater rating, joint orientation adjustment) or direct manual RMR input (`0–100`).
   - **Barton Q-System:** Full 6-parameter calculation $Q = (RQD / J_n) \cdot (J_r / J_a) \cdot (J_w / SRF)$ with ESR presets (`0.8–3.0`) or direct manual Q input (`0.001–1000`).
   - **Hoek–Brown GSI:** Interactive General Rock Mass 2D geological matrix (Hoek & Marinos, 2000), Flysch structural matrix Classes A–H (Marinos & Hoek), intact rock property presets (`mi`), Generalized Hoek–Brown failure envelope chart, and estimated deformation modulus $E_{rm}$ (Hoek & Diederichs, 2006).
   - **Unified Groundwater Synchronization (`src/utils/waterConditions.ts`):** Synchronizes 5 qualitative groundwater states (`dry`, `damp`, `wet`, `dripping`, `flowing`) between RMR groundwater ratings and Barton $J_w$.
   - **Geotechnical Consistency Engine (`src/utils/consistencyValidation.ts`):** Detects discrepancies between user-supplied `RMR`, `GSI`, and `Q` values using empirical correlations and suggests alignment actions.
3. **Excavability & Rippability Assessment (`src/components/excavability/`)**
   - **Franklin, Broch & Walton (1971):** Log-log plot of fracture spacing $I_f$ vs. point load strength $I_{s(50)}$ classifying *Dig*, *Rip*, *Blast to Loosen*, and *Blast to Fracture*, plus excavability index $I_{ex} = I_{s(50)} \cdot I_f$.
   - **GSI & Rock Mass Excavability:** Parametric TBM/Roadheader feasibility and empirical specific energy estimation.
   - **Drilling & Blasting Estimator (Isaksson 2002 framing):** Parametric estimation of specific charge ($q$), specific drilling ($SD$), Drilling Rate Index ($DRI$) estimate, advance per round, and overbreak risk.
   - **Weaver (1975) Rippability Rating Chart (RRC):** 6-parameter weighted rating (`5–100`) mapped to Classes I–V and bulldozer/ripper class recommendations.
4. **Stand-up Time Estimation (`src/components/standup/`)**
   - **Bieniawski (1989):** Digitized envelope chart and log-linear interpolation of stand-up time vs. unsupported span and RMR.
   - **Barton Q-System:** Equivalent dimension $D_e = \text{Span}/ESR$, maximum unsupported span $S_{\max} = 2 \cdot ESR \cdot Q^{0.4}$, stability ratio, and empirical stand-up duration estimate.
5. **Empirical Support Design (`src/components/support/`)**
   - **Bieniawski RMR89 (Table 4):** Excavation advance, rock bolts, shotcrete, and steel set guidance (with validity scope notice: 10 m horseshoe, $\sigma_v < 25\text{ MPa}$, drill & blast).
   - **Barton NMT / Grimstad & Barton (1993):** Quantified Support Categories 1–9 with Steel Fiber-Reinforced Shotcrete (`Sfr`, E500/E700/E1000) + `RRS-A/B/C` vs. plain shotcrete/mesh, bolt length & spacing, and interactive support chart.
   - **Deere et al. (1969) / Merritt (1972):** RQD-based rock load height and support guidelines.
   - **Russo (1998 / 2014 Multiple Graph):** Competency index $I_C$, face extrusion $\delta_0$, plastic radius $R_p/R_0$, behavioral Section Types (`A`–`F`), hazard codes (`H1`–`H4`), and pre-support mitigations (`Ma1`–`Ma8`, `Mb1`–`Mb8`).
   - **Hoek / GSI Squeezing Evaluation:** Stress-strength ratio $\sigma_{cm}/p_0$, squeezing severity, radial strain estimate, and indicative support pressure $P_i$.
6. **Rock Load & Opening Stress Analysis (`src/components/rockload/`)**
   - **Terzaghi (1946)** Table 6-8 (9 ground conditions)
   - **Cording et al. (1971)** crown and sidewall rock load
   - **Grimstad & Barton (1993)** roof and wall support pressure
   - **Hoek (1999)** critical support pressure & plastic radius
   - **Kirsch (1898)** elastic boundary tangential stresses & radial stress profile ($\sigma_r, \sigma_\theta$)
   - **Deere et al. (1970)** RQD rock load height
   - **Cross-Method Comparison Tab** synthesizing roof pressures across all implemented methods.
7. **Project Scenarios & `*.stemd` File Persistence (`src/utils/scenarioStorage.ts`)**
   - Includes 5 built-in benchmark project profiles (Highway Class II, Hydropower Class III, Urban Subway Class IV, Deep Squeezing Class V, Powerhouse Cavern Class I).
   - Create, duplicate, edit, import, and export single scenarios or full collections as JSON-based `*.stemd` files, plus automatic `localStorage` persistence.
8. **Project Report Hub & Multi-Format Export (`src/components/report/`)**
   - Toggleable report sections (`Inputs`, `Excavability`, `Stand-up Time`, `Support`, `Rock Load`, `Signatures`).
   - **Cards View** and **Official A4 Document Preview**.
   - Export to **Word (`.docx`)**, **PDF (`.pdf`)**, **Markdown (`.md`)**, **Clipboard Text**, **Web Share** (mobile browsers where supported), and **Print**.
9. **Multi-Platform Native Experience & Bilingual UI**
   - Instant runtime switching between **English (LTR)** and **Persian (RTL)** with bundled offline `Vazirmatn` variable font.
   - Adaptive UI: Windows Desktop Menu Bar (`File`, `Edit`, `View`, `Window`, `Help`) with keyboard shortcuts & Undo/Redo, plus touch-optimized Android layout with bottom navigation bar, quick sheets, and swipe navigation.

---

## Screenshots

### Windows Desktop & Android Mobile Editions (`v1.0.0`)

| Windows Desktop Edition (`Portable EXE`) | Android Mobile Edition (`ARMv8 APK`) |
| :---: | :---: |
| <img src="./docs/images/windows-edition.png" alt="TunnelApp Windows Desktop Edition" width="600" /> | <img src="./docs/images/android-edition.png" alt="TunnelApp Android Mobile Edition" width="230" /> |

### Modules & Technical Charts

| Module | Preview |
| :--- | :--- |
| **Interactive Workbench (Desktop EN)** | ![TunnelApp Workbench Desktop](./docs/images/workbench-desktop.png) |
| **Hoek–Brown GSI & Classification** | ![Hoek-Brown GSI Classification](./docs/images/classification-gsi.png) |
| **Franklin (1971) Excavability Chart** | ![Franklin Excavability Chart](./docs/images/excavability-franklin.png) |
| **Bieniawski & Barton Stand-up Time** | ![Bieniawski and Barton Stand-up Time Charts](./docs/images/standup-charts.png) |
| **Barton Q-System Support Chart (`Sfr`)** | ![Barton Q Support Chart](./docs/images/support-barton.png) |
| **Rock Load & Opening Stress Comparison** | ![Rock Load Comparison](./docs/images/rockload-comparison.png) |
| **Official A4 Report & Export Bar** | ![Official A4 Engineering Report](./docs/images/report-official-a4.png) |
| **Android Stand-up Time Mobile View** | <img src="./docs/images/mobile-android.png" alt="Android Mobile View" width="320" /> |

---

## Architecture & Offline Capability

- **Core Application:** Client-side Single Page Application built with **React 19.0.1**, **TypeScript ~5.8.2**, **Vite 6.2.3**, **Tailwind CSS 4.1.14**, and **Recharts 3.10.1**.
- **Zero Backend / Cloud Requirement:** All engineering computations, charts, `.docx` generation (`docx`), and `.pdf` generation (`jspdf` + `html2canvas-pro`) run locally on the client device with no external API calls.
- **Windows Portable Desktop Host (`scripts/TunnelappLauncher.cs`):** A lightweight native C# `.NET Framework 4.x` executable that embeds compressed web assets (`TunnelappAssets`) and `Microsoft.Web.WebView2` (`1.0.4370.26`), serving the UI locally via `https://tunnelapp.local` and persisting settings/scenarios in a portable `TunnelappData\` directory alongside the `.exe` (with automatic fallback to a fixed loopback port + local Edge/Chrome `--app` window if WebView2 Runtime is absent).
- **Android Wrapper (`scripts/repack-apk.cjs`, `scripts/build-armv8-apk.sh`):** Native Android WebView shell (`arm64-v8a`) packaging the compiled `dist/` assets offline, plus standard PWA support (`public/manifest.json`).

---

## Installation & Running the Application

Detailed instructions for Windows Portable, Android APK, and developer builds are available in **[`docs/en/installation.md`](./docs/en/installation.md)** (Persian: **[`docs/fa/installation.md`](./docs/fa/installation.md)**).

### Option A: Windows Portable Executable (End Users — Windows 10 / 11)
1. Download `Tunnelapp1.0-Portable.exe` (or `Tunnelapp1.0.exe`) from the [GitHub Releases](https://github.com/saeedjmza/Rock-Tunneling-Suite/releases/tag/Tunneling) page (or locate `release/Tunnelapp1.0.exe` in the repository).
2. Place the executable in a writable folder (so `TunnelappData\` can store your local scenarios beside the executable).
3. Double-click to launch in a standalone desktop window—no installation or internet connection required.

### Option B: Android APK (End Users)
1. Download `Tunnelapp1.0-armv8.apk` from [GitHub Releases](https://github.com/saeedjmza/Rock-Tunneling-Suite/releases/tag/Tunneling) (or `release/Tunnelapp1.0-armv8.apk`).
2. Enable installation from trusted unknown sources when prompted and install on your Android (`arm64-v8a`) device.

### Option C: Run from Source (Developers)
**Prerequisites:** Node.js (v20+ recommended; tested in CI with Node 20) and `npm`.

```bash
# 1. Clone the repository
git clone https://github.com/saeedjmza/Rock-Tunneling-Suite.git
cd Rock-Tunneling-Suite

# 2. Install dependencies
npm install

# 3. Start the development server (http://localhost:3000)
npm run dev

# 4. Type-check and build production assets
npm run lint
npm run build
```

Offline Windows `.exe` and Android `.apk` repackaging scripts (`build-exe.bat`, `build-apk.bat`) are documented in [`docs/en/installation.md`](./docs/en/installation.md).

---

## Basic Workflow

For step-by-step instructions, see **[`docs/en/user-guide.md`](./docs/en/user-guide.md)**.

1. **Select or Create a Project Scenario:** Choose one of the 5 built-in benchmark scenarios or create/import a `*.stemd` project file.
2. **Enter Site & Rock Mass Parameters:** Use the **Workbench** or open **1. Classification** to compute `RMR89`, `Q`, and `GSI` from components or enter verified values manually.
3. **Review Cross-Method Consistency:** Inspect any automated `GeotechnicalWarningBanner` alerts if `RMR`, `GSI`, and `Q` diverge beyond empirical ranges.
4. **Evaluate Excavability, Stand-up Time, Support & Rock Load:** Navigate through Tabs `2` to `5` to review charts, support tables, face stability (Russo), squeezing behavior, and boundary stresses (Kirsch).
5. **Generate Reports:** Open **6. Project Report**, fill in project metadata (title, designer, reviewer), select desired sections, and export to `.docx`, `.pdf`, or `.md`.

---

## Implemented Calculation Methods & Engineering References

Full equations, constants, source-code mappings, and implemented approximations are documented in **[`docs/en/calculation-method.md`](./docs/en/calculation-method.md)**.

| Module | Implemented Methods | Source Module | Primary References Cited in Code |
| :--- | :--- | :--- | :--- |
| **Classification (RMR)** | RMR89 table ratings (UCS, RQD, spacing) & Classes I–V | `src/utils/rmrCalculation.ts` | Bieniawski (1989) |
| **Stand-up Time (RMR)** | Log-linear interpolation on digitized upper/lower envelopes | `src/utils/rmrCalculation.ts` | Bieniawski (1989) |
| **Classification & Stand-up (Q)** | 6-parameter $Q$, $D_e$, $S_{\max} = 2 \cdot ESR \cdot Q^{0.4}$, Q-RMR correlations, support Categories 1–9 (`Sfr`, `RRS`), empirical Q stand-up time | `src/utils/qCalculation.ts` | Barton, Lien & Lunde (1974); Grimstad & Barton (1993); Barton (2002) |
| **GSI & Hoek–Brown** | General Matrix, Flysch A–H, $m_b, s, a, \sigma_{tm}, \sigma_{cm}$, $E_{rm}$, simplified $c, \phi$ | `src/utils/gsiCalculation.ts` | Hoek (1994); Hoek & Marinos (2000); Marinos & Hoek (2001); Hoek et al. (2002); Hoek & Diederichs (2006) |
| **Support Systems** | RMR Table 4, Q Categories 1–9, Deere/Merritt RQD support, Russo Section Types (`A`–`F`), GSI Squeezing demand | `src/utils/rmrCalculation.ts`, `src/utils/qCalculation.ts`, `src/utils/supportCalculation.ts` | Bieniawski (1989); Grimstad & Barton (1993); Deere et al. (1969); Merritt (1972); Russo (1998 / 2014); Hoek et al. (1995); Hoek & Marinos (2000) |
| **Excavability** | $I_{ex}$ chart (`Dig/Rip/Blast`), GSI/SE heuristic, Drilling/Blasting parametric estimator, Weaver RRC | `src/utils/excavabilityCalculation.ts` | Franklin, Broch & Walton (1971); Hoek & Karzulovic (2000) framing; Isaksson (2002) framing; Weaver (1975) |
| **Rock Load & Stress** | Terzaghi Table 6-8, Cording crown/wall, Grimstad & Barton pressure, Hoek critical pressure, Kirsch boundary/radial stresses, Deere RQD load | `src/utils/rockLoadCalculation.ts` | Terzaghi (1946); Cording et al. (1971); Barton et al. (1980); Grimstad & Barton (1993); Hoek (1999); Kirsch (1898); Deere et al. (1970) |
| **Groundwater & Consistency** | 5-state $RMR_{gw} \leftrightarrow J_w$ sync; cross-index warning thresholds | `src/utils/waterConditions.ts`, `src/utils/consistencyValidation.ts` | Bieniawski (1976, 1989); Barton (2002); Hoek et al. (1995, 2002) |

---

## Supported Input & Output Parameters

**Primary Inputs (`SavedTunnelInputs` / `ProjectScenarioData` in `src/types.ts`, `src/utils/storage.ts`):**
- **Geometry & Usage:** Tunnel Span $B$ (`0.5–30 m`), Height $H_t$ (`0.5–30 m`), Overburden Depth $H$ (`1–3000 m`), Excavation Support Ratio $ESR$ (`0.5–5.0`).
- **Rock Mass & Intact Properties:** `RMR89` (`0–100`), Barton `Q` (`0.001–1000`), `GSI` (`5–100`), `RQD` (`0–100%`), Intact $\sigma_{ci}$ / `UCS` (`1–400 MPa`), Point Load $I_{s(50)}$ (`0.1–20 MPa`), Hoek–Brown $m_i$ (`1–50`), Disturbance Factor $D$ (`0.0–1.0`), Unit Weight $\gamma$ (`15–40 kN/m³`), Stress Ratio $K_0$ (`0.2–4.0`).
- **Discontinuities & Q/RMR Components:** Joint Spacing (`0.01–5.0 m`), $J_n$ (`0.5–20`), $J_r$ (`0.5–5.0`), $J_a$ (`0.75–20`), $SRF$ (`0.25–20`), Unified Groundwater (`dry` to `flowing`, $RMR_{gw} \in [0,15]$, $J_w \in [0.05, 1.0]$), RMR discontinuity condition & orientation ratings, Weaver RRC inputs (`Vp`, hardness, weathering, continuity, gouge).

**Primary Outputs:**
- Classification grades & descriptions (`RMR` Classes I–V, `Q` Classes 1–9, `GSI` rock mass strength $\sigma_{cm}$, tensile strength $\sigma_{tm}$, $E_{rm}$, equivalent $c$ & $\phi$).
- Excavability method, Weaver RRC score/rippability class, estimated blast specific charge $q$, specific drilling $SD$, and $DRI$ estimate.
- Stand-up time (hours & formatted units), maximum unsupported span, and stability status (`safe`, `warning`, `critical`, `impossible`).
- Multi-method support prescriptions (bolt length/spacing, `Sfr` thickness & energy class, `RRS-A/B/C`, steel sets, Russo ST sections & `Ma`/`Mb` mitigations, squeezing strain & $P_i$).
- Rock loads ($H_p$, $P_v$, $P_h$), critical pressure ($P_{cr}$), and Kirsch elastic tangential stresses ($\sigma_{\theta,\text{roof}}, \sigma_{\theta,\text{wall}}$) & radial stress curves.
- Exports: `.stemd`, `.docx`, `.pdf`, `.md`, and plain text.

---

## Known Limitations & Simplifications

Full engineering and software limitations are documented in **[`docs/en/limitations.md`](./docs/en/limitations.md)**. Key highlights:

- **Empirical Scope Only:** Empirical charts carry inherent scatter and assume typical blocky/jointed rock masses; they do not capture explicit structural wedge kinematics (e.g., Unwedge), anisotropic bedding/foliation, dynamic/seismic loading, or coupled groundwater seepage.
- **Simplified Analytical & Heuristic Equations in Code:**
  - Equivalent Mohr–Coulomb $(c, \phi)$ in `src/utils/gsiCalculation.ts` uses a fixed normalized confining stress factor (`0.1`) instead of depth-dependent $\sigma'_{3,\max}$ calibration from Hoek et al. (2002).
  - `calculateHoekCriticalSupportPressure` in `src/utils/rockLoadCalculation.ts` passes hardcoded defaults $m_i = 12, D = 0.0$ when evaluating rock mass parameters.
  - `calculateQStandUpTime` uses a software-calibrated empirical power/log relationship where Barton's Q chart natively evaluates unsupported span vs. $D_e$ rather than explicit time-to-collapse.
  - `calculateGsiExcavability` (`SE`) and `calculateIsakssonExcavability` (`q`, `SD`, `DRI`) use parametric empirical approximations rather than full laboratory/field NTNU DRI regressions.
  - Bolt length formula differs slightly between `qCalculation.ts` ($L = 2 + 0.15(B/ESR)$) and `rockLoadCalculation.ts` ($L = (2 + 0.15B)/ESR$).
- **Testing & PDF Limitations:** No automated unit test suite is currently configured (`npm run lint` runs TypeScript compilation checking only). In PDF export, the primary raster capture (`html2canvas-pro`) supports full Persian RTL rendering, while the structured `jsPDF` fallback renders English text only.

---

## Verification & Validation Status

- **Automated Unit/Integration Tests:** **Not yet implemented** (only TypeScript static check `tsc --noEmit` is present).
- **Engineering Benchmark Validation:** **Not yet verified / Pending execution.**
- A structured verification plan and benchmark/result templates have been prepared in [`validation/`](./validation/README.md) to benchmark all implemented routines against textbook cases (Bieniawski 1989, Barton 2002, Hoek et al. 2002, Terzaghi 1946, Kirsch 1898, Weaver 1975).

---

## Roadmap

Planned milestones (unimplemented until verified in future commits):
1. Execute engineering benchmark validation suite (`validation/validation-plan.md`) and publish verified comparison reports.
2. Add automated unit tests (e.g., Vitest) covering all calculation modules in `src/utils/`.
3. Resolve documented calculation discrepancies/simplifications (passing user `mi` and `dFactor` into `calculateHoekCriticalSupportPressure`, depth-dependent $\sigma'_{3,\max}$ option in Hoek–Brown Mohr–Coulomb fitting, unifying bolt length $L$ formulation).
4. Add Persian font embedding for native vector PDF export fallback.
5. Publish verified benchmark validation results and signed GitHub `v1.0.0` release assets.

---

## Contributing

Contributions from geotechnical engineers, rock mechanics researchers, and software developers are welcome! Please read **[`CONTRIBUTING.md`](./CONTRIBUTING.md)** and our **[`CODE_OF_CONDUCT.md`](./CODE_OF_CONDUCT.md)** before submitting pull requests or reporting calculation discrepancies.

---

## License

**TunnelApp 1.0** is open-source software licensed under the **Apache License, Version 2.0** — see the [`LICENSE`](./LICENSE) file for the full text.

- Several source modules in `src/` include `SPDX-License-Identifier: Apache-2.0` headers, and `package.json` declares `"license": "Apache-2.0"`.
- Bundled third-party components retain their respective open-source licenses: MIT-licensed npm dependencies, Apache-2.0 TypeScript tooling, BSD-3-Clause `Microsoft.Web.WebView2` binaries (`scripts/webview2/LICENSE.txt`), and SIL Open Font License 1.1 `Vazirmatn` font (`src/assets/fonts/LICENSE`).

---

## Downloads & Releases

- **Source Repository:** [https://github.com/saeedjmza/Rock-Tunneling-Suite](https://github.com/saeedjmza/Rock-Tunneling-Suite)
- **Releases Page (Windows Portable EXE & Android APK):** [https://github.com/saeedjmza/Rock-Tunneling-Suite/releases/tag/Tunneling](https://github.com/saeedjmza/Rock-Tunneling-Suite/releases/tag/Tunneling)

---

## Bug Reporting & Contact

- **Software Bugs, Feature Requests & Engineering Calculation Discrepancies:** Please open an issue using our structured templates in [`.github/ISSUE_TEMPLATE/`](./.github/ISSUE_TEMPLATE/).
- **Design Director & Lead Engineer:** Saeed Jamali Zavareh (Ph.D. in Rock Mechanics Engineering, Faculty Member, Tarbiat Modares University)
  - Academic Email: `s.jamali@modares.ac.ir`
  - Personal Email: `Saeed.jm.za@gmail.com`
  - Phone / WhatsApp: `+989124282899`

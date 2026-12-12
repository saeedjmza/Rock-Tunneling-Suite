# Changelog

All notable changes to **TunnelApp** (`tunnel-standup-time-calculator`) will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html) where applicable.

> **Note:** Only verified state present in the current repository snapshot (`1.0.0`) is listed below. Historical pre-release commits or dates outside the repository metadata are not fabricated. Release date: *Requires confirmation prior to tagging `v1.0.0`*.

## [1.0.0] - Unreleased (Public Release Preparation)

### Added
- **Bilingual Geotechnical Workspace:** Full English (LTR) and Persian (RTL) UI with bundled offline `Vazirmatn` font (`src/assets/fonts/`).
- **Engineering Workbench (`src/components/workbench/InteractiveGuiWorkbench.tsx`):** Unified parameter editing, synchronized groundwater mapping (`src/utils/waterConditions.ts`), and cross-index consistency validation (`src/utils/consistencyValidation.ts`).
- **Rock Mass Classification Hub (`src/components/classification/`):**
  - Bieniawski `RMR89` 6-component wizard and manual mode (`src/utils/rmrCalculation.ts`).
  - Barton `Q-System` 6-parameter calculator (`RQD`, `Jn`, `Jr`, `Ja`, `Jw`, `SRF`) with `ESR` presets and Q–RMR correlations (`src/utils/qCalculation.ts`).
  - Hoek–Brown `GSI` General Rock Mass matrix, Marinos & Hoek Flysch matrix (`A`–`H`), intact rock properties (`mi`), failure envelope chart, and `Hoek & Diederichs (2006)` deformation modulus (`src/utils/gsiCalculation.ts`).
- **Excavability & Rippability (`src/components/excavability/`, `src/utils/excavabilityCalculation.ts`):**
  - Franklin, Broch & Walton (1971) `Iex` log-log chart.
  - GSI-based TBM/Roadheader heuristic assessment.
  - Parametric drilling & blasting estimator (Isaksson 2002 framing).
  - Weaver (1975) Rippability Rating Chart (RRC).
- **Stand-up Time (`src/components/standup/`):** Bieniawski (1989) envelope chart and Barton Q-System `Smax` / stability ratio analysis.
- **Empirical Support Design (`src/components/support/`, `src/utils/supportCalculation.ts`):**
  - Bieniawski (1989) Table 4 recommendations with explicit validity scope warning.
  - Grimstad & Barton (1993) Categories 1–9 (`Sfr` E500/E700/E1000, `RRS-A/B/C`, plain shotcrete/mesh) and interactive Q-Support chart.
  - Deere et al. (1969) / Merritt (1972) RQD support.
  - Russo (1998 / 2014 Multiple Graph) face stability, ST section types (`A`–`F`), hazard codes (`H1`–`H4`), and mitigations (`Ma1`–`Ma8`, `Mb1`–`Mb8`).
  - Hoek / GSI squeezing demand evaluation.
- **Rock Load & Opening Stress (`src/components/rockload/`, `src/utils/rockLoadCalculation.ts`):**
  - Terzaghi (1946), Cording et al. (1971), Grimstad & Barton (1993), Hoek (1999) critical support pressure, Kirsch (1898) elastic stresses + radial distribution, Deere et al. (1970), and multi-method comparison tab.
- **Project Scenarios (`*.stemd`) & Reporting (`src/utils/scenarioStorage.ts`, `src/components/report/`):**
  - 5 built-in benchmark engineering scenarios and local storage persistence (`src/utils/storage.ts`).
  - Configurable report checklist, Cards view & A4 Official Document View, plus export to Word (`.docx`), PDF (`.pdf`), Markdown (`.md`), clipboard copy, share sheet, and print.
- **Standalone Offline Packaging:**
  - Portable single-file Windows Desktop executable (`scripts/TunnelappLauncher.cs`) embedding compressed web assets and `Microsoft.Web.WebView2` (`1.0.4370.26`) with portable `TunnelappData\` persistence and offline build script (`build-exe.bat`).
  - Offline Android `arm64-v8a` APK packaging (`build-apk.bat`, `scripts/repack-apk.cjs`) and PWA manifest (`public/manifest.json`).
- **Open-Source Public Release Documentation & Governance:** Added Apache License 2.0 (`LICENSE`), `README.md`, `README_FA.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `CITATION.cff`, bilingual `docs/en/` and `docs/fa/`, `validation/` framework templates, and `.github/` issue/PR templates.

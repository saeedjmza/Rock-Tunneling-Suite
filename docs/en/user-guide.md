# User Guide (English)

This guide explains the actual workflow implemented in **TunnelApp 1.0**, covering workspace navigation, parameter entry, classification modules, engineering calculations, scenario management, and report generation.

---

## 1. Interface Layout & Language Switching

- **Bilingual Switch:** Click the language toggle (`EN / فارسی`) in the top toolbar (Desktop) or top/drawer menu (Mobile) to switch instantly between **English (LTR)** and **Persian (RTL)**.
- **Desktop vs. Mobile Layout (`src/App.tsx`):**
  - **Windows / Desktop (`>= 768px`):** Displays the `WindowsMenuBar` (`File`, `Edit`, `View`, `Window`, `Help`) with open scenario tabs, Undo/Redo, zoom controls, keyboard shortcuts (`KeyboardShortcutsModal`), and the main 7-tab bar.
  - **Android / Touch Screens:** Automatically adapts to `AndroidTopBar`, `AndroidBottomNav`, slide-out navigation/menu drawers, quick parameter sheets (`AndroidQuickSheet`, `AndroidScenarioSheet`), and horizontal swipe gestures between tabs.

![Android Mobile Interface](../images/mobile-android.png)

---

## 2. Managing Project Scenarios (`*.stemd`)

1. **Built-in Benchmark Scenarios:** On first launch, 5 built-in scenarios are loaded (`src/utils/scenarioStorage.ts`):
   - Highway Tunnel — Good Rock Mass (`Class II`, $B=10.5\text{ m}, H=320\text{ m}, RMR=72, Q=18.5$)
   - Hydropower Headrace Tunnel — Fair Rock (`Class III`, $B=6.5\text{ m}, H=220\text{ m}, RMR=52, Q=4.5$)
   - Urban Subway in Fault Zone — Poor Rock (`Class IV`, $B=8.8\text{ m}, H=35\text{ m}, RMR=32, Q=0.45$)
   - Deep Water Transfer Tunnel — High Squeezing (`Class V`, $B=5.2\text{ m}, H=750\text{ m}, RMR=18, Q=0.08$)
   - Large Underground Powerhouse Cavern — Very Good Rock (`Class I`, $B=18.0\text{ m}, H=160\text{ m}, RMR=85, Q=45$)
2. **Creating, Editing & Saving:**
   - Use **File → New Scenario (`Ctrl+N`)** or the scenario switcher to save a custom profile.
   - Use **Save (`Ctrl+S`)** or **Save As (`Ctrl+Shift+S`)** to persist changes in `localStorage`.
3. **Exporting & Importing `*.stemd` Files:**
   - Export either the active scenario or all scenarios into a portable JSON-formatted `.stemd` file for sharing with colleagues or archival.
   - Import `.stemd` files via **File → Open (`Ctrl+O`)**. Built-in benchmarks remain protected from deletion while imported scenarios can be freely edited.

---

## 3. Step-by-Step Engineering Workflow

### Step 1: Tunnel Engineering Workbench (`workbench`)
The **Workbench** (`InteractiveGuiWorkbench.tsx`) provides a single-screen overview where all key inputs are grouped into filters (`All`, `Geometry`, `Rock Mass`, `Discontinuities`, `Water & Stress`):
- Adjust **Span $B$**, **Height $H_t$**, **Overburden Depth $H$**, **ESR**, **Unit Weight $\gamma$**, and **Stress Ratio $K_0$**.
- Update intact rock strength (**UCS** / $I_{s(50)}$) and classification indices (`RMR`, `Q`, `GSI`, `RQD`).
- Monitor live summary cards for stand-up time, Barton support category, Terzaghi/Hoek pressures, and Franklin excavability.

![Interactive Geotechnical GUI Workbench](../images/workbench-desktop.png)

### Step 2: Rock Mass Classification (`1. Classification`)
Switch between three specialized sub-tabs (`RMR89`, `Barton Q`, `GSI`):
- **RMR89 (`RmrClassificationTab.tsx`):** Choose **Components Mode** to rate UCS, RQD, spacing, discontinuity conditions (persistence, aperture, roughness, infilling, weathering), groundwater, and orientation adjustment, or switch to **Manual Mode** to enter a known RMR (`0–100`).
- **Barton Q (`QClassificationTab.tsx`):** Choose **Components Mode** to select `RQD`, `Jn`, `Jr`, `Ja`, `Jw`, and `SRF` presets (plus `ESR` facility type) and compute $Q$, or use **Manual Mode** (`0.001–1000`).
- **Hoek–Brown GSI (`GsiClassificationTab.tsx`):** Toggle between **General Rock Mass** (2D structure × surface chart) and **Flysch** (`Classes A–H`), select an intact rock preset (updating $m_i$ and $\sigma_{ci}$), set disturbance factor $D$ (`0.0–1.0`), and inspect the plotted Hoek–Brown failure envelope alongside estimated $c, \phi, \sigma_{cm}, E_{rm}$.

#### Cross-Method Consistency Banner (`GeotechnicalWarningBanner`)
Whenever `RMR`, `GSI`, and `Q` diverge significantly from empirical correlations ($GSI \approx RMR - 5$, $RMR \approx 9 \ln Q + 44$), a **Warning** or **Critical** banner displays the discrepancy and offers one-click synchronization actions if desired.

![Hoek-Brown GSI Classification Matrix](../images/classification-gsi.png)

### Step 3: Excavability Assessment (`2. Excavability`)
Review four empirical views inside `ExcavabilityHub.tsx`:
- **Comparison Tab:** Side-by-side summary of Franklin, GSI/Mechanized, Drilling & Blasting, and Weaver ratings.
- **Franklin (1971) Chart:** Visualizes $(I_f, I_{s(50)})$ on a log-log scatter plot across *Dig*, *Rip*, *Blast to Loosen*, and *Blast to Fracture* zones.
- **GSI & Mechanized:** Estimates $\sigma_{cm}$, TBM/Roadheader feasibility, and an empirical specific energy (`SE`) curve.
- **Drilling & Blasting (Isaksson 2002 framing) & Weaver (1975) RRC:** Inspect specific charge ($q$), specific drilling ($SD$), `DRI` estimate, and interactively score Weaver's 6 rippability inputs ($V_p$, hardness, weathering, spacing, continuity, gouge).

![Franklin 1971 Excavability Log-Log Chart](../images/excavability-franklin.png)

### Step 4: Stand-up Time Estimation (`3. Stand-up Time`)
Select **Bieniawski RMR**, **Barton Q-System**, or **Both** inside `StandupTimeHub.tsx`:
- Inspect the formatted stand-up duration, stability status badge (`safe`, `warning`, `critical`, `impossible`), maximum allowable/unsupported span, and plotted position on the **Bieniawski (1989) Log-Time vs. Span Chart** and **Barton Log-Q vs. $D_e$ Chart**.

![Bieniawski and Barton Stand-up Time Charts](../images/standup-charts.png)

### Step 5: Empirical Support Design (`4. Support`)
Compare support recommendations across five sub-tabs inside `SupportHub.tsx`:
- **RMR Table 4:** View excavation method, rock bolt pattern, shotcrete thickness, and steel sets (note the 10 m horseshoe / $\sigma_v < 25\text{ MPa}$ scope advisory).
- **Barton Q Chart:** Inspect quantized NMT Category (1–9), bolt length & spacing, `Sfr` thickness & energy absorption (`E500/E700/E1000`), `RRS-A/B/C` reinforcement, and comparison against plain shotcrete/mesh.
- **Deere/Merritt RQD Support:** View RQD grade, $H_p$, and support rules.
- **Russo (1998/2014) Multiple Graph:** Inspect competency index $I_C$, face extrusion $\delta_0$, plastic radius $R_p/R_0$, behavioral Section Type (`A`–`F`), hazard code (`H1`–`H4`), and `Ma`/`Mb` pre-support mitigations (you may adjust $K_0$ and Brittleness Index $I_f = \sigma_c/\sigma_t$ directly in the support sliders).
- **Hoek/GSI Squeezing:** Check $\sigma_{cm}/p_0$ squeezing severity, strain %, and required pressure $P_i$.

![Barton Q-System Sfr Support Chart](../images/support-barton.png)

### Step 6: Rock Load & Opening Stress (`5. Rock Load`)
Explore `RockLoadHub.tsx` sub-tabs:
- **Terzaghi (1946)** (auto-suggested or manually selectable ground classes 1–9)
- **Cording et al. (1971)** crown and sidewall loads
- **Barton & Grimstad (1993)** roof and wall pressures
- **Hoek (1999)** critical support pressure $P_{cr}$
- **Kirsch (1898)** elastic crown/sidewall tangential stresses and radial $\sigma_r, \sigma_\theta$ plots (`r/a = 1..4`)
- **Comparison** synthesizing crown pressures across Terzaghi, Barton, Cording, Hoek, and Deere.

![Comprehensive Rock Load and Stress Comparison](../images/rockload-comparison.png)

### Step 7: Report Generation & Export (`6. Report`)
Open `ProjectReportHub.tsx`:
1. Enter optional **Project Title**, **Designer Name/Title**, and **Approver/Reviewer Name/Title**.
2. Toggle which sections to include (`Inputs`, `Excavability`, `Stand-up Time`, `Support`, `Rock Load`, `Signatures`).
3. Switch between **Cards** view and **Official Document (A4)** view.
4. Export using:
   - **Copy Report:** Plain-text report to clipboard.
   - **Word (`.docx`):** Formatted multi-table Word document (RTL-aware for Persian).
   - **Download PDF (`.pdf`):** High-resolution A4 PDF generated from the Official Document sheet (with native English `jsPDF` fallback if canvas capture fails).
   - **Markdown (`.md`):** Portable text/Markdown file.
   - **Share / Print:** Native Web Share sheet (where supported) or OS print dialog (on Android APK, Print routes to PDF download).

![Official A4 Engineering Document & Export Bar](../images/report-official-a4.png)

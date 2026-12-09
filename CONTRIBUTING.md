# Contributing to TunnelApp

Thank you for your interest in contributing to **TunnelApp**! Whether you are a geotechnical engineer reviewing empirical equations, a rock mechanics researcher sharing benchmark cases, or a software developer improving UI/packaging, your contributions help make open-source tunneling tools safer and more reliable.

Please also read our [Code of Conduct](./CODE_OF_CONDUCT.md) before participating.

---

## Types of Contributions

1. **Engineering Calculation Discrepancies (High Priority)**
   - Found a mismatch with a published formula, chart boundary, unit conversion, or empirical table?
   - **Please use the dedicated [Engineering Calculation Discrepancy Issue Template](./.github/ISSUE_TEMPLATE/calculation_discrepancy.yml)** rather than the general software bug template.
2. **Software Bug Reports**
   - UI layout issues, `.docx`/`.pdf` export defects, `.stemd` import/export errors, or Windows EXE / Android APK packaging issues.
   - Use the [Bug Report Template](./.github/ISSUE_TEMPLATE/bug_report.yml).
3. **Feature Requests & Validation Benchmarks**
   - Proposals for new empirical/analytical methods, unit test suites, or published benchmark verification cases.
   - Use the [Feature Request Template](./.github/ISSUE_TEMPLATE/feature_request.yml).
4. **Pull Requests**
   - Documentation improvements, UI enhancements, verified bug fixes, unit tests, and properly cited engineering calculation updates.

---

## Development Setup

**Prerequisites:**
- Node.js `v20+` and `npm`
- Git

```bash
git clone https://github.com/saeedjmza/Rock-Tunneling-Suite.git
cd Rock-Tunneling-Suite
npm install
npm run dev
```

Before opening a Pull Request, run the verification commands:

```bash
npm run lint     # Runs TypeScript type checking (tsc --noEmit)
npm run build    # Verifies production Vite build and asset bundle packing
```

---

## Code Style & Documentation Expectations

- **Language & Typing:** Write strict **TypeScript** matching the existing `tsconfig.json` and modular structure (`src/utils/` for pure calculation/persistence logic, `src/components/` for React UI).
- **Styling:** Use **Tailwind CSS v4** utility classes (`src/index.css`). Keep RTL (`fa`) and LTR (`en`) layouts balanced, including print/A4 document views.
- **Bilingual Labels:** New user-facing UI strings and calculation descriptions should provide both `Fa` (Persian) and `En` (English) labels, keeping standard international rock mechanics symbols and SI units (`m`, `MPa`, `kPa`, `kN/m³`, `hours`, `mm`).
- **No Unverified Claims:** Never claim an empirical method, standard, or validation result is implemented unless it is present in source code and referenced accurately.

---

## Engineering Calculation Verification Requirements

Any Pull Request that adds or modifies an engineering calculation in `src/utils/` **must**:

1. **Cite the Exact Primary Reference:** Specify author(s), publication year, paper/book title, and equation or table/figure number (e.g., *Hoek, Carranza-Torres & Corkum, 2002, Eq. 5*).
2. **State Explicit Units & Domain Limits:** Document input/output units, clamping behavior, and known validity boundaries (e.g., span range, $\sigma_v$ limits, intact rock vs. rock mass parameters).
3. **Disclose Simplifications:** If a digitized curve, heuristic interpolation, or default constant is used (rather than an exact closed-form equation), clearly document it in code comments and update [`docs/en/calculation-method.md`](./docs/en/calculation-method.md), [`docs/fa/calculation-method.md`](./docs/fa/calculation-method.md), and `limitations.md`.
4. **Provide Hand/Reference Verification:** Include at least one worked hand calculation or textbook benchmark input/output pair in the Pull Request description (or under `validation/`).

---

## Testing Requirements

- At minimum, `npm run lint` (`tsc --noEmit`) and `npm run build` must succeed with zero errors.
- Note that the repository does not yet include an automated test runner (`vitest` / `jest`). Contributors adding calculation changes are strongly encouraged to provide reproducible verification inputs/outputs using [`validation/benchmark-template.md`](./validation/benchmark-template.md) and [`validation/results-template.md`](./validation/results-template.md).

---

## Pull Request Process

1. Fork the repository and create a descriptive feature or fix branch (e.g., `fix/hoek-critical-pressure-inputs` or `docs/add-validation-case`).
2. Keep changes focused; avoid unrelated refactoring of stable calculation modules.
3. Update relevant documentation (`docs/en/`, `docs/fa/`, `CHANGELOG.md` under `[Unreleased]`) when behavior or public docs change.
4. Complete the checklist in [`.github/PULL_REQUEST_TEMPLATE.md`](./.github/PULL_REQUEST_TEMPLATE.md).

# Engineering Verification & Validation Framework

This directory defines the structured verification and validation (V&V) plan and benchmark documentation templates for **TunnelApp 1.0**.

> **Current Status:** **Not yet verified.** No automated unit test runner or signed-off benchmark validation suite has been completed at the time of `v1.0.0` public release preparation. Benchmark results must **never** be fabricated; every entry added to this directory must come from actual execution against independent hand calculations or published textbook/paper reference solutions.

---

## Contents

| File | Purpose |
| :--- | :--- |
| [`validation-plan.md`](./validation-plan.md) | Master V&V matrix identifying priority benchmark tests across all 6 calculation modules, persistence, and exports |
| [`benchmark-template.md`](./benchmark-template.md) | Standard template for defining a reproducible engineering test case with reference citations and expected tolerance |
| [`results-template.md`](./results-template.md) | Standard template for recording actual software outputs, software version/commit hash, error %, and reviewer sign-off |

---

## How to Contribute Validation Cases

1. Copy `benchmark-template.md` to define a published or hand-verified benchmark problem (e.g., `validation/cases/BM-HB-01.md`).
2. Run **TunnelApp** using those exact inputs and record the outputs in a copy of `results-template.md`.
3. If the difference exceeds acceptable engineering tolerance (typically $\le 1\%$ for closed-form analytical formulas and within digitized chart tolerance for empirical envelopes), file an issue using the **[Engineering Calculation Discrepancy template](../.github/ISSUE_TEMPLATE/calculation_discrepancy.yml)**.

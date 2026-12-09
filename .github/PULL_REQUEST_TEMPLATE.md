## Summary

Describe the problem solved or feature added by this Pull Request.

Related Issue(s): `#`

---

## Type of Change

- [ ] Bug fix (non-breaking software fix)
- [ ] Engineering calculation correction or new empirical/analytical method
- [ ] Validation benchmark / unit test addition
- [ ] Documentation update (English / Persian)
- [ ] UI / UX / Export / Packaging improvement

---

## Engineering & Code Checklist

- [ ] `npm run lint` (`tsc --noEmit`) passes with zero errors.
- [ ] `npm run build` completes cleanly.
- [ ] Both English (`en`, LTR) and Persian (`fa`, RTL) labels/layouts were checked (if UI changed).
- [ ] **If modifying `src/utils/*.ts` engineering calculations:**
  - [ ] Primary engineering literature reference (author, year, equation/table) is cited in code comments.
  - [ ] Units, domain clamping, and assumptions are documented in `docs/en/calculation-method.md` and `docs/fa/calculation-method.md`.
  - [ ] Documented any simplifications or scope bounds in `docs/en/limitations.md` and `docs/fa/limitations.md`.
  - [ ] Provided at least one hand calculation or reference benchmark check below.

## Verification Notes / Test Case

Provide test inputs and expected vs. observed outputs (if applicable):

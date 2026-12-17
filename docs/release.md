# Release preflight

Run:

```sh
npm run release:preflight
```

The preflight runs formatting, strict TypeScript, lint, unit tests, SciPy reference checks, production build, and npm audit. The SciPy script checks the shared t-test and one-way ANOVA reference constants; the unit tests compare the application to those constants. It does not create commits or tags.

A release is blocked when:

- Any preflight command fails.
- Any changed statistical method lacks a documented fixture and tolerance.
- External Minitab/R/NIST verification is unresolved for the claimed phase.
- Browser manual review or 500k-row browser editing benchmark is incomplete.

Before tagging a completed phase:

1. Run `npm run release:preflight`.
2. Run `npm run e2e`.
3. Review `docs/verification.md` and `PROGRESS.md`.
4. Record the verification scope in the phase release notes.
5. Create a commit and tag only after those checks pass.

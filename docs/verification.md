# Verification policy

MeanStat marks results according to the available evidence:

- `unverified`: no fixture or independent reference comparison has demonstrated the result.
- `fixture`: a focused hand-calculated or implementation fixture has passed.
- `externally-verified`: a documented independent reference or package fixture has passed within a stated tolerance.

Current external fixtures include SciPy 1.18.1 comparisons for one-sample t, Welch t, Pearson/Spearman/Kendall correlations, Mann-Whitney, chi-square, one-way ANOVA, linear regression, normal KS, binomial/Poisson, proportion and Poisson CDF/mean methods.

Minitab, R, NIST, and other independent method families remain pending until reproducible fixtures and tolerances are available locally. Browser accessibility checks are automated WCAG A/AA checks and do not replace manual screen-reader or keyboard review.

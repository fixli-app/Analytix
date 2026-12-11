# MeanStat

MeanStat is a local, English-first statistical workbench. It is an independent project and does not reproduce another product's branding or interface assets.

MeanStat includes a virtualized worksheet, persistent workbook and analysis history, statistical workers, quality tools, reports, macros, a decision guide, dashboard, and a production PWA shell. A feature remains implementation-limited or unverified unless its code and fixtures demonstrate otherwise.

## Run locally

Requires Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev
```

Quality commands:

```sh
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
npm audit --omit=dev
npm run benchmark:workbook
npm run release:preflight
npm run e2e
```

Production SEO sitemap:

Set the public HTTPS deployment URL once and build. This generates the sitemap, robots sitemap reference, and static canonical and sharing URLs:

```sh
MEANSTAT_SITE_URL=https://your-domain.example npm run build
```

On Windows PowerShell, use `$env:MEANSTAT_SITE_URL='https://www.meanstat.com'; npm run build`.
Deploy the contents of `dist` to make `/robots.txt`, `/llms.txt`, the guides, and `/sitemap.xml` available at the public domain. The build alone does not publish the site.

Production preview:

```sh
npm run build
npm run preview
```

## Current functionality

- Virtualized editable worksheet with an example production dataset, numeric/text columns, row and column insertion, ascending sort, keyboard undo/redo, rectangular TSV copy/cut/paste, and drag-fill from the selection handle.
- Data menu: ascending/descending typed sort, insert/delete active row, delete active column (last-column guard), and replace missing values. These operations are undoable.
- Swedish-aware, case-insensitive quick search filters visible rows without changing the underlying worksheet; the virtualized grid retains original row indexes.
- Calculate menu: worker-backed sample z-score standardization, stored in a new undoable numeric column; missing observations remain missing.
- Statistics menu: two-sided one-sample t-test with editable hypothesized mean and α, p-value, confidence interval, conclusion, and explicit untested assumptions.
- Statistics menu: one-sample Z-test with explicitly known population standard deviation, editable hypothesized mean and α, p-value, and confidence interval.
- Statistics menu: two-sample Z-test for independent means with separately known population standard deviations, hypothesized difference, α, p-value, and confidence interval.
- Statistics menu: two-sided Welch two-sample t-test with selectable numeric columns, hypothesized mean difference, α, p-value, confidence interval, conclusion, and explicit untested assumptions.
- Statistics menu: paired t-test based on row-aligned observations, with pairwise missing-data handling, α, confidence interval, conclusion, and explicit untested assumptions.
- Statistics menu: one-proportion Z-test for binary 0/1 columns, with normal-approximation expected counts and a Wilson score confidence interval.
- Statistics menu: two-proportion Z-test for two independent binary columns, using pooled null standard error and a Newcombe-Wilson confidence interval.
- Statistics menu: Pearson correlation and sample covariance, with two-sided t inference and Fisher-z confidence interval.
- Statistics menu: one-sample Poisson event-rate score test with exposure input, normal-approximation p-value, and Garwood confidence interval.
- Statistics menu: two-sample Poisson rate test with separate exposures, pooled null-rate variance, and a confidence interval for the rate difference.
- Statistics menu: compare two variances with F, Bartlett, and median-centered Levene tests; normality assumptions for F/Bartlett are disclosed.
- Statistics menu: one-way ANOVA for independent groups with group summaries, F-test, η²/ω², and Tukey-Kramer adjusted pairwise intervals/p-values; equal variance and normality are not tested.
- Statistics menu: balanced two-way ANOVA with both main effects, their interaction, effect-specific F tests/partial η², a full ANOVA table, and factor-cell summaries; at least two observations per cell are required, and assumption checks plus unbalanced models remain unimplemented.
- Statistics menu: multiple linear regression with QR fitting, numeric and treatment-coded categorical predictors, optional centered quadratic terms and pairwise interactions, coefficient confidence intervals and t tests, overall F test, R²/adjusted R², VIF, Durbin-Watson, leverage, standardized residuals, Cook's distance, and fitted/prediction intervals; model selection, transformations, and residual plots remain outstanding.
- Statistics menu: Kaplan-Meier survival curves with right-censored observations, Greenwood log-log pointwise confidence bands, median survival and confidence limits, at-risk/event/censor tables, and a two-group log-rank test; censored exponential and Weibull MLEs with parameter estimates, median, likelihood, AIC/BIC, and fitted curves; life-data regression, three-or-more-group inference, and other survival methods remain outstanding.
- Statistics menu: linear/quadratic time trends, gap-aware trailing moving average, simple exponential and Holt smoothing, plus ACF/PACF; forecasts and fitted values are shown with model summaries, while seasonal methods, forecast intervals, and ARIMA remain outstanding.
- Statistics menu: power and sample-size calculations for one-/two-sample Z means, one-/two-proportion tests, and one-/two-sample Poisson rates; solve either achieved power or minimum integer sample size and show a power curve using two-sided normal approximations.
- Statistics menu: two-level full-factorial DOE creation for 2–8 factors with numeric low/high settings, replicates, center points, seeded run-order randomization, plus worker-based main-effect/interaction analysis; operation budget and full-corner requirements are enforced, but reference validation remains outstanding.
- Statistics menu: Mann–Whitney, Kruskal–Wallis, exact sign test, median-based runs test, Wilcoxon signed-rank with Walsh/Hodges–Lehmann estimate, Mood median, and Friedman for row-aligned blocks; approximation and tie handling are disclosed.
- Statistics menu: seeded percentile-bootstrap intervals for mean, median, standard deviation, and variance plus two-sided Monte Carlo permutation tests for independent mean/median differences; operation count is capped and Monte Carlo p-values use the plus-one correction.
- Statistics menu: Pearson chi-square independence test with observed and expected contingency counts, Cramér's V, and small-cell diagnostics.
- Statistics menu: chi-square goodness-of-fit for equal or user-specified category probabilities, including expected categories with zero observations; reports observed/expected counts, probability model, and small-cell warnings.
- Statistics menu: two-sided Fisher exact test for 2×2 tables, with fixed margins and an odds-ratio estimate.
- Statistics menu: normal process capability for individual measurements, including Cp/Cpk, Pp/Ppk, optional Cpm, observed/expected PPM, and within Z-bench without a 1.5σ shift.
- Graphs menu: interactive I-MR control charts with individuals and moving-range panels, 3σ control limits, beyond-limit signals, and an eight-points-on-one-side run rule.
- Quality menu: Xbar-R and Xbar-S subgroup charts for balanced subgroups of size 2–10, with three-sigma limits and beyond-limit signals.
- Graphs menu: histogram, grouped/ungrouped boxplot and individual-value plot, scatterplot, frequency bar chart, Pareto with cumulative percentage, empirical CDF, and row-ordered time series; Plotly loads on demand and provides toolbar image export.
- Graphs menu: normal Q-Q plot with Blom plotting positions and a fitted normal reference line.
- Editor menu: local multi-board flowchart canvas with draggable start/end, process, decision, and document shapes; connectable arrows, editable labels/colors/arrowheads/line styles, autosave, v1 board migration, and per-board JSON export. Collaboration, comments, and general-purpose sticky-note/freehand tools are not included.
- Quality menu: locally saved DMAIC phase checklist/notes, SIPOC worksheet, 6M Ishikawa cause categories, five-why root-cause chain, editable FMEA with validated S/O/D scoring and RPN, check sheet, and DPU/PPM/DPMO/yield/sigma-level calculator.
- Quality menu: crossed Gage R&R using balanced two-way ANOVA with interaction, variance components, %contribution, %study variation, optional %tolerance, and ndc; balanced complete data are required.
- Statistics menu: two-sided Kolmogorov-Smirnov test against a fully specified normal distribution; μ and σ are supplied by the user.
- Statistics menu: Anderson-Darling normality test with estimated sample mean/standard deviation, Stephens-adjusted statistic, p-value approximation, and selectable α; at least 8 complete observations are required.
- Statistics menu: Poisson goodness-of-fit for nonnegative integer counts, with estimated or specified λ, adjacent low-expected-count classes pooled, and degrees of freedom adjusted for estimation.
- Workbook: create, switch, rename, and delete independent worksheet tabs; select rectangular cell ranges with Shift-click, Shift-arrow, or mouse drag and copy as Excel-compatible TSV. Worksheet data is included in versioned `.statlab` projects and IndexedDB autosave; legacy single-sheet projects remain supported.
- Data operations: create row subsets with multiple AND/OR rules and numeric/date intervals; split rows into category worksheets; rank with configurable tie handling; encode categories; stack/unstack; merge worksheets by column name/type; convert column types with all-row validation; create seeded samples without replacement; and generate uniform, normal, binomial, Poisson, exponential, gamma, chi-square, F, Weibull, lognormal, or Student-t data.
- CSV and maintained `@e965/xlsx` spreadsheet import; CSV export; JSON `.meanstat` project open/save with `.statlab` legacy project compatibility; browser IndexedDB autosave.
- English-only interface with a persistent light/dark theme.
- Worker-backed descriptive summary: count, mean, median, sample standard deviation, variance, standard error, R-7 quartiles, range, minimum, and maximum. Missing/non-finite observations are excluded; an empty numeric sample returns a readable error.
- Persistent session history and active-result restore, comparison of compatible analyses, persistent dashboard blocks, report builder, macro recorder, and analysis decision guide.
- Report exports include HTML, browser print/PDF, Word-compatible DOC and real DOCX/PDF packages; macros replay workbook actions locally.
- Statistics include TOST equivalence, known-sigma variable acceptance sampling, Ryan-Joiner, exact Mann-Whitney, response surface, AR1, ordinal and Cox regression, nested/ANCOVA/MANOVA, and subgroup capability.

## Verification status

SciPy 1.18.1 comparison fixtures cover one-sample t, Welch t, Pearson/Spearman/Kendall correlation, Mann-Whitney, chi-square, one-way ANOVA, linear regression, normal KS, binomial, Poisson mean/CDF and proportion methods. Minitab, R and NIST full-method verification remains pending for the entire app. No method is presented as Minitab-verified unless an independent reference fixture is documented in `src/stats/verification.ts`.

## Verification status

| Analysis                                                                                              | Status                                            | Evidence                                                                                                                                                                                                          |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Descriptive summary subset (n, mean, median, sample SD, variance, SE, R-7 quartiles, range, min, max) | Implemented; not independently reference-verified | `src/stats/__tests__/descriptive.test.ts`; hand-calculated fixture `[1, 2, 3, 4]`; explicit tolerance for sample SD/variance/SE. An external NIST/R/SciPy reference comparison remains                            |
| Sample z-score standardization                                                                        | Implemented; not independently reference-verified | `src/stats/__tests__/transform.test.ts`; hand-calculated fixture `[1, 2, 3] -> [-1, 0, 1]`; an external reference comparison remains                                                                              |
| Two-sided one-sample t-test                                                                           | Implemented; not independently reference-verified | `src/stats/__tests__/oneSampleT.test.ts`; fixture `[2, 3, 5, 4, 6]`, μ₀=3; expected p=0.23019964108; an external NIST/R/SciPy comparison remains                                                                  |
| Two-sided one-sample Z-test                                                                           | Implemented; not independently reference-verified | `src/stats/__tests__/oneSampleZ.test.ts`; fixture `[1, 2, 3]`, μ₀=2, known σ=1; normal p-value and CI fixture; an external reference comparison remains                                                           |
| Two-sided two-sample Z-test                                                                           | Implemented; not independently reference-verified | `src/stats/__tests__/twoSampleZ.test.ts`; fixture `[2, 3, 4, 5]` vs `[1, 2, 3, 4]`, known σ₁=σ₂=1; external comparison remains                                                                                    |
| Two-sided Welch two-sample t-test                                                                     | Implemented; not independently reference-verified | `src/stats/__tests__/twoSampleT.test.ts`; fixture `[5, 7, 8, 6, 9]` vs `[2, 3, 4, 5, 6]`; unequal-variance CI and p-value fixture; an external reference comparison remains                                       |
| Paired two-sided t-test                                                                               | Implemented; not independently reference-verified | `src/stats/__tests__/pairedT.test.ts`; within-row difference fixture; missing pairs omitted; an external reference comparison remains                                                                             |
| Two-sided one-proportion Z-test                                                                       | Implemented; not independently reference-verified | `src/stats/__tests__/oneProportion.test.ts`; 26/40 successes vs p₀=0.5; Wilson interval and p-value fixture; an external reference comparison remains                                                             |
| Two-sided two-proportion Z-test                                                                       | Implemented; not independently reference-verified | `src/stats/__tests__/twoProportions.test.ts`; 26/40 vs 18/40; pooled z and Newcombe-Wilson interval fixture; an external reference comparison remains                                                             |
| Pearson correlation/covariance                                                                        | Implemented; not independently reference-verified | `src/stats/__tests__/correlation.test.ts`; five-pair fixture with r=−0.8; t p-value and Fisher-z interval fixture; an external reference comparison remains                                                       |
| One-sample Poisson event rate                                                                         | Implemented; not independently reference-verified | `src/stats/__tests__/oneSamplePoissonRate.test.ts`; counts `[0, 1, 2]`, exposure 1, λ₀=0.5; score p-value and Garwood interval fixture; an external reference comparison remains                                  |
| Two-sample Poisson event rates                                                                        | Implemented; not independently reference-verified | `src/stats/__tests__/twoSamplePoissonRate.test.ts`; 4/4 vs 12/4 events/exposure; pooled z and rate-difference interval fixture; an external reference comparison remains                                          |
| Two-sample variance comparisons (F, Bartlett, Levene)                                                 | Implemented; not independently reference-verified | `src/stats/__tests__/compareVariances.test.ts`; equal sample variance fixture and explicit normality caveat; external reference comparison remains                                                                |
| One-way ANOVA with Tukey-Kramer comparisons                                                           | Implemented; not independently reference-verified | `src/stats/__tests__/oneWayAnova.test.ts`; hand-calculated sums of squares/effect sizes and two-group t identity; multi-group studentized-range integration and assumptions need reference checks                 |
| Balanced two-way ANOVA with interaction                                                               | Implemented; not independently reference-verified | `src/stats/__tests__/twoWayAnova.test.ts`; hand fixture checks main/interaction/error sums of squares, F tests, partial η², complete cases, and balanced-design validation; external reference comparison remains |
| Multiple linear regression with QR inference and diagnostics                                          | Implemented; not independently reference-verified | `src/stats/__tests__/linearRegression.test.ts`; known-coefficient fixture checks SE, intervals, VIF, residuals, Durbin-Watson, leverage, rank rejection, and missing rows; external reference comparison remains  |
| Categorical, quadratic, and interaction regression terms                                              | Implemented; not independently reference-verified | `src/stats/__tests__/regressionModel.test.ts`; treatment reference coding, centered square term, categorical interaction, complete cases, and model-term limit fixtures; external reference comparison remains    |
| Kaplan-Meier survival and two-group log-rank                                                          | Implemented; not independently reference-verified | `src/stats/__tests__/survival.test.ts`; product-limit estimates, Greenwood bands, medians, censoring, log-rank score/variance, and all-censored groups; external survival reference comparison remains            |
| Censored exponential and Weibull survival fits                                                        | Implemented; not independently reference-verified | `src/stats/__tests__/parametricSurvival.test.ts`; closed-form exponential MLE, censored likelihood, Weibull boundary, AIC/BIC, and non-estimable group fixtures; external reference comparison remains            |
| Time-series trend, smoothing, ACF/PACF, and short-horizon forecasts                                   | Implemented; not independently reference-verified | `src/stats/__tests__/timeSeries.test.ts`; QR trend, gap-aware moving average, SES/Holt forecasts, lag correlations, and missing-series guards; external forecasting reference comparison remains                  |
| Power and sample size for Z, proportion, and Poisson tests                                            | Implemented; not independently reference-verified | `src/stats/__tests__/power.test.ts`; normal-tail formula, minimum-N search, equal two-group allocation, Poisson exposure, and invalid-input fixtures; noncentral-t/ANOVA and external reference checks remain     |
| Two-level full-factorial DOE                                                                          | Implemented; not independently reference-verified | `src/doe/__tests__/twoLevelFactorial.test.ts`; reproducible design, known A/B/AB effects, sums of squares, F tails, incomplete-design rejection; external DOE reference comparison remains                        |
| Nonparametric tests (Mann–Whitney, Kruskal–Wallis, sign, runs, Wilcoxon, Mood, Friedman)              | Implemented; not independently reference-verified | `src/stats/__tests__/nonparametric.test.ts`; hand fixtures for U/H/sign/runs/Walsh/Mood/Friedman; rank-test approximations and external reference comparisons remain                                              |
| Bootstrap intervals and mean/median permutation tests                                                 | Implemented; not independently reference-verified | `src/stats/__tests__/resampling.test.ts`; deterministic percentile CI for four statistics and seeded two-sided mean/median permutation fixtures; external reference checks remain                                 |
| Kolmogorov-Smirnov vs fully specified normal                                                          | Implemented; not independently reference-verified | `src/stats/__tests__/normalKs.test.ts`; fixed μ/σ fixture; estimated-parameter Lilliefors correction is not implemented                                                                                           |
| Chi-square test of independence                                                                       | Implemented; not independently reference-verified | `src/stats/__tests__/chiSquare.test.ts`; 2×2 fixture with expected counts and Cramér's V; external reference comparison remains                                                                                   |
| Chi-square goodness-of-fit                                                                            | Implemented; not independently reference-verified | `src/stats/__tests__/chiSquareGoodnessOfFit.test.ts`; equal and specified probability fixtures, including a zero-observation category; external reference comparison remains                                      |
| Two-sided Fisher exact test                                                                           | Implemented; not independently reference-verified | `src/stats/__tests__/fisherExact.test.ts`; classic 2×2 fixture `[[1, 9], [11, 3]]`; exact p-value and odds-ratio fixture; external reference comparison remains                                                   |
| Normal process capability (individual measurements)                                                   | Implemented; not independently reference-verified | `src/stats/__tests__/processCapability.test.ts`; hand-calculated `[1, 2, 3, 4, 5]` fixture; within SD uses moving range/1.128; stability and normality remain unchecked                                           |
| I-MR control charts                                                                                   | Implemented; not independently reference-verified | `src/stats/__tests__/imrControlChart.test.ts`; hand-calculated `[1, 2, 3, 4, 5]` limits, out-of-control and run-rule fixtures; external reference comparison remains                                              |
| Xbar-R/Xbar-S subgroup charts                                                                         | Implemented; not independently reference-verified | `src/quality/__tests__/subgroupControlChart.test.ts`; hand-calculated n=2 Xbar-R and n=4 Xbar-S limits; complete balanced groups required; browser-rendered both chart pairs                                      |
| Anderson-Darling normality test                                                                       | Implemented; not independently reference-verified | `src/stats/__tests__/normalAndersonDarling.test.ts`; order/missingness, strong-deviation and invalid-sample fixtures; Stephens p-value approximation remains unverified                                           |
| Poisson goodness-of-fit                                                                               | Implemented; not independently reference-verified | `src/stats/__tests__/poissonGoodnessOfFit.test.ts`; λ=2 count fixture, adjacent pooling, adjusted df and invalid count cases; chi-square approximation remains unverified                                         |
| General-purpose graphs (9 types)                                                                      | Implemented; browser-rendering checked            | `src/charts/__tests__/graphData.test.ts`; grouped data, paired missingness, frequency/Pareto aggregation, ECDF and normal Q-Q fixtures; graph browser checks remain                                               |
| DPU/PPM/DPMO and sigma-level calculator                                                               | Implemented; not independently reference-verified | `src/quality/__tests__/defectMetrics.test.ts`; hand-calculated 100-unit fixture and input validation; sigma shift is user-selectable                                                                              |
| FMEA risk-priority number                                                                             | Implemented; formula fixture checked              | `src/quality/__tests__/fmea.test.ts`; RPN = severity × occurrence × detection on 1–10 integer scales; no universal RPN threshold is implied                                                                       |
| Crossed Gage R&R                                                                                      | Implemented; not independently reference-verified | `src/quality/__tests__/gageRr.test.ts`; balanced fixture with known variance components and incomplete/unbalanced-design checks; normality and independence remain unchecked                                      |
| Other requested statistical analyses                                                                  | Not started                                       | No implementation or reference fixture yet                                                                                                                                                                        |

The eighty-eight current tests cover descriptive summaries, standardization, specified-normal KS, chi-square independence and uniform goodness-of-fit, Fisher exact, normal individual-measurement process capability, I-MR control charts, eight graph-data types, one-/two-sample Z, correlation/covariance, one-/two-proportion tests, one-/two-sample and paired t-tests, one-/two-sample Poisson rates, F/Bartlett/Levene comparisons, row search, and workbook editing/history/data operations. This is not the requested 90% statistics coverage target. Statistical analysis fixtures are hand-calculated; none is currently marked independently verified.

The test-summary paragraph above is the graph-builder baseline. The current suite has 95 tests, including FMEA scoring and DPU/PPM/DPMO calculations. Quality templates are browser-tested but are not part of the statistical reference-verification claim.

The test-summary paragraph above is the quality-toolkit baseline. The current suite has 98 tests, including the crossed Gage R&R model and its balanced-design validation fixture.

Latest suite update: 111 tests, including crossed Gage R&R, balanced Xbar-R/Xbar-S subgroup fixtures, Anderson-Darling, normal Q-Q, and Poisson GOF.

## Architecture

- `src/stats`: pure statistical functions, independent of React.
- `src/workers`: Comlink worker entry and client.
- `src/store`: Zustand + Immer workbook state and history.
- `src/utils`: IndexedDB project autosave.
- `src/i18n`: Swedish and English resources.
- `src/components`, `src/dialogs`, `src/charts`, `src/io`, `src/macros`, and `docs` are reserved for the planned modules as they are implemented.

The app uses React 18, strict TypeScript, Vite, Tailwind CSS, TanStack Virtual, Papa Parse, SheetJS, jStat distribution functions, Plotly, Radix, Vitest/Testing Library, Playwright, ESLint, Prettier, and Husky dependencies. A dependency being installed does not imply its feature is implemented.

## Limitations and verification

MeanStat is a broad incremental implementation, not a claim of complete Minitab replacement parity. Minitab, R, NIST, and full-method external verification remain pending for most analyses. SciPy 1.18.1 fixture coverage exists for selected one-sample t, Welch t, Pearson, Mann-Whitney, chi-square, one-way ANOVA, proportion, and Poisson methods.

The KS implementation requires user-specified normal parameters; estimated-parameter Lilliefors correction is unfinished. The 500,000-row performance goal has not been benchmarked, and Plotly's graph chunk remains large. Session and workbook exports are browser-based and depend on the host browser supporting downloads. See [docs/verification.md](docs/verification.md) for status policy.

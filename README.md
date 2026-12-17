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
npm run e2e:offline
```

Production SEO sitemap:

Set the public HTTPS deployment URL once and build. This generates the sitemap, robots sitemap reference, and static canonical and sharing URLs:

```sh
MEANSTAT_SITE_URL=https://your-domain.example npm run build
```

On Windows PowerShell, use `$env:MEANSTAT_SITE_URL='https://www.meanstat.com'; npm run build`.
Deploy the contents of `dist` to make `/robots.txt`, `/llms.txt`, the guides, and `/sitemap.xml` available at the public domain. The build alone does not publish the site.

The home page links to a static HTML learning center covering statistical tests, control charts,
DMAIC and local Stickyboard workshops. Each new guide has its own title, description, canonical
URL and social metadata. For production, set `MEANSTAT_SITE_URL` (or `PUBLIC_SITE_URL`) to the
actual public origin before building; otherwise no sitemap is generated and the static guides
retain their default `https://www.meanstat.com` canonical URLs. Serve all pages and assets with
successful HTTP responses, allow crawling, and submit the generated sitemap in Google Search
Console. Indexing and ranking are controlled by search engines and are not guaranteed. A site
must be publicly reachable for search engines to crawl it.

Production preview:

```sh
npm run build
npm run preview
```

## Offline use

Open the production app once while connected and keep the tab open until **Offline ready** appears.
The app caches its local build, statistical worker, charts, report dependencies, guides and
innovation illustrations; the current build requires roughly 30 MiB of browser storage. The
development server does not provide offline support. Service workers require HTTPS or localhost.

Select the offline status for details. If setup fails, reconnect, check browser storage and retry
by reopening the app. If an offline update is ready, close all MeanStat tabs and reopen it to
activate the complete update. The previous version remains available until the new one is ready.
Browser storage may still be cleared or evicted, and offline availability is not a backup.

## Local data and complete backups

The current workbook autosave is in IndexedDB (`meanstat-projects`, `workbooks/autosave`). Analysis history, dashboard data, macros, project settings, Quality Studio, flowcharts, Innovation Studio, the innovation portfolio and Stickyboard use browser localStorage keys beginning with `meanstat-`. Legacy `statlab-` and `moreanalys-` localStorage keys are also included; a legacy IndexedDB workbook is migrated when no current autosave exists.

Use **Local backup** on the home screen or **Settings → Local data and backup** to download a versioned `.json` backup. It contains the current workbook and all three MeanStat key prefixes for this origin, but not browser caches, other sites, downloaded files or temporary undo history. For a consistent backup, stop editing and close other MeanStat tabs while exporting: collection is not an atomic snapshot across tabs. The standard file is **not encrypted**. An optional password-protected AES-GCM backup is also available; a lost password cannot be recovered. The normal `.meanstat` workbook export is not a complete backup.

To restore, select a complete local backup, unlock it if encrypted, review its date and contents, close other MeanStat tabs, and confirm replacement. The app reloads and validates the file, including its integrity digest. An encrypted backup is decrypted locally and temporarily staged unencrypted in browser storage. A local recovery journal permits retry or rollback if restoration is interrupted or storage is full; keep your own backup file until you have checked the result. The browser may clear or evict local data, so export backups regularly. You can request persistent browser storage in the backup panel, but it does not prevent manual clearing or replace backups. Multiple tabs are not synchronized and must not edit during restoration.

Workbook autosave uses an IndexedDB revision check to reject conflicting writes from another tab running the updated app. The affected tab keeps its changes in memory and offers a `.meanstat` export before reload; it does not merge changes.

Portfolio, Stickyboard, Innovation Studio, Quality Toolkit and flowcharts use Web Locks and revision checks for local edits. Conflicting changes are not merged. Before reloading, export the affected portfolio, boards, Studio project, quality workspace or all flowcharts as unencrypted JSON. Stickyboard and flowchart imports add copies; Studio and quality imports replace the current workspace after confirmation. Flowchart closing is blocked during pending saves and asks for confirmation if a save failed.

Analysis history and comparison, the active analysis, report settings, dashboard blocks and model, and the project name also use revision-checked local saves. If they conflict, keep the affected tab open and download a recovery backup from Local backup. It contains this tab's workbook and substitutes its unsaved versions of failed entries, not the other tab's versions; inspect and retain both before restoring. Recovery backup is refused if any reported error lacks a snapshot. Other tools have their own recovery exports. Macro additions and deletions instead operate on the latest saved collection under a lock; an unsaved recording can be exported and later imported as an unencrypted JSON copy. Closing or reloading a tab with recorded actions requests a browser warning, which the browser may suppress. Active recordings and temporary undo history are not included in complete backups.

The report builder saves its title, subtitle, chart option and selected analysis IDs locally. It uses results from the analysis history, not an independent report snapshot; missing selected results block export until restored or the selection is changed. The history retains at most 40 results. Replacing a project or clearing the history warns that results will be removed; a workbook export alone does not preserve them.

Worksheet paste accepts quoted tab-separated cells, including embedded tabs and line breaks. It extends columns when necessary, infers types for new columns, and supports undo of the entire paste. Check inferred types in the column headers; types can be changed without rewriting values, and incompatible non-empty values prevent numeric or date changes.

Contingency-table preview and analysis are not optimized for many distinct categories and may become unresponsive; reduce category levels before using them on high-cardinality data.

These safeguards coordinate updated app tabs only within the same origin and browser profile; they do not synchronize tabs, merge conflicting documents or protect against older app versions. If Web Locks are unavailable, protected localStorage writes fail rather than overwrite data. Theme and language remain last-write-wins preferences. Restore is not coordinated across open tabs: close the other tabs before restoring. Browser storage can still be cleared or evicted, so keep separate backups.

Run `npx playwright test --config playwright.backup.config.ts` for local-backup and multi-tab checks in Chromium, Firefox and WebKit. Offline browser tests also include a server-unreachable check because Firefox's offline emulation does not reliably block service-worker fetches.

The interface uses installed or system fonts; it does not fetch fonts from an external service.

For CSV files with no detectable delimiter, a single parsed column is imported with a warning to check the worksheet. Other CSV parsing errors stop the import without replacing the workbook.

## Writing assistance

The app requests English spell checking and autocorrection from the browser. Right-click a word to use the browser's spelling suggestions; automatic correction and dictionaries depend on the browser and device settings. Worksheet cells and the formula bar opt out of autocorrection to avoid changing data or formulas. MeanStat does not send text to a spelling service, but browser features such as enhanced spell check may send text to the browser provider. Disable those features and use a local dictionary to keep writing assistance local. Use the pencil button in a column header to rename it; this also works with keyboard and touch.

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
- Creative solutions: local Stickyboard with editable notes and free-standing headings or text. Add text with a style and font size, drag it around the board, or select it to edit, move, resize and arrange its layer relative to notes. Multi-selection, group movement, search, board templates, session undo/redo, JSON export/import, and transfer of notes to the local innovation portfolio are supported. Board data is stored separately from the workbook; history is not retained after reload and conflicts are detected rather than synchronized.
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

One-sample, Welch and paired t-tests and one-way ANOVA are compared with shared SciPy 1.18.1 reference fixtures for the cases and tolerances in [the verification policy](docs/verification.md). Passing selected fixtures does not certify every result or assumption. Some older standalone reference checks did not test MeanStat output; their historical pass counts are not evidence of full-method verification. Other entries below describe implementation and hand fixtures unless specifically stated otherwise.

| Analysis                                                                                              | Status                                            | Evidence                                                                                                                                                                                                          |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Descriptive summary subset (n, mean, median, sample SD, variance, SE, R-7 quartiles, range, min, max) | Implemented; not independently reference-verified | `src/stats/__tests__/descriptive.test.ts`; hand-calculated fixture `[1, 2, 3, 4]`; explicit tolerance for sample SD/variance/SE. An external NIST/R/SciPy reference comparison remains                            |
| Sample z-score standardization                                                                        | Implemented; not independently reference-verified | `src/stats/__tests__/transform.test.ts`; hand-calculated fixture `[1, 2, 3] -> [-1, 0, 1]`; an external reference comparison remains                                                                              |
| Two-sided one-sample t-test                                                                           | Selected SciPy fixtures passed                    | `src/stats/__tests__/oneSampleT.test.ts`; nonzero null, 90% interval and small p-value; see verification policy for tolerances and limitations.                                                                   |
| Two-sided one-sample Z-test                                                                           | Implemented; not independently reference-verified | `src/stats/__tests__/oneSampleZ.test.ts`; fixture `[1, 2, 3]`, μ₀=2, known σ=1; normal p-value and CI fixture; an external reference comparison remains                                                           |
| Two-sided two-sample Z-test                                                                           | Implemented; not independently reference-verified | `src/stats/__tests__/twoSampleZ.test.ts`; fixture `[2, 3, 4, 5]` vs `[1, 2, 3, 4]`, known σ₁=σ₂=1; external comparison remains                                                                                    |
| Two-sided Welch two-sample t-test                                                                     | Selected SciPy fixtures passed                    | `src/stats/__tests__/twoSampleT.test.ts`; unequal sizes, nonzero null, 90% interval and small p-value.                                                                                                            |
| Paired two-sided t-test                                                                               | Selected SciPy fixtures passed                    | `src/stats/__tests__/pairedT.test.ts`; nonzero null, missing pair, 90% interval and small p-value.                                                                                                                |
| Two-sided one-proportion Z-test                                                                       | Implemented; not independently reference-verified | `src/stats/__tests__/oneProportion.test.ts`; 26/40 successes vs p₀=0.5; Wilson interval and p-value fixture; an external reference comparison remains                                                             |
| Two-sided two-proportion Z-test                                                                       | Implemented; not independently reference-verified | `src/stats/__tests__/twoProportions.test.ts`; 26/40 vs 18/40; pooled z and Newcombe-Wilson interval fixture; an external reference comparison remains                                                             |
| Pearson correlation/covariance                                                                        | Selected coefficient reference fixture passed     | `src/stats/__tests__/correlation.test.ts`; the perfect-correlation coefficient has a SciPy comparison; inference and intervals need further independent fixtures.                                                 |
| One-sample Poisson event rate                                                                         | Implemented; not independently reference-verified | `src/stats/__tests__/oneSamplePoissonRate.test.ts`; counts `[0, 1, 2]`, exposure 1, λ₀=0.5; score p-value and Garwood interval fixture; an external reference comparison remains                                  |
| Two-sample Poisson event rates                                                                        | Implemented; not independently reference-verified | `src/stats/__tests__/twoSamplePoissonRate.test.ts`; 4/4 vs 12/4 events/exposure; pooled z and rate-difference interval fixture; an external reference comparison remains                                          |
| Two-sample variance comparisons (F, Bartlett, Levene)                                                 | Implemented; not independently reference-verified | `src/stats/__tests__/compareVariances.test.ts`; equal sample variance fixture and explicit normality caveat; external reference comparison remains                                                                |
| One-way ANOVA with Tukey-Kramer comparisons                                                           | Selected SciPy fixtures passed                    | `src/stats/__tests__/oneWayAnova.test.ts`; balanced, unequal-size and low-df cases, selected intervals and tails; extreme multi-group tails and assumptions remain unverified.                                    |
| Balanced two-way ANOVA with interaction                                                               | Implemented; not independently reference-verified | `src/stats/__tests__/twoWayAnova.test.ts`; hand fixture checks main/interaction/error sums of squares, F tests, partial η², complete cases, and balanced-design validation; external reference comparison remains |
| Multiple linear regression with QR inference and diagnostics                                          | Implemented; not independently reference-verified | `src/stats/__tests__/linearRegression.test.ts`; known-coefficient fixture checks SE, intervals, VIF, residuals, Durbin-Watson, leverage, rank rejection, and missing rows; external reference comparison remains  |
| Categorical, quadratic, and interaction regression terms                                              | Implemented; not independently reference-verified | `src/stats/__tests__/regressionModel.test.ts`; treatment reference coding, centered square term, categorical interaction, complete cases, and model-term limit fixtures; external reference comparison remains    |
| Kaplan-Meier survival and two-group log-rank                                                          | Implemented; not independently reference-verified | `src/stats/__tests__/survival.test.ts`; product-limit estimates, Greenwood bands, medians, censoring, log-rank score/variance, and all-censored groups; external survival reference comparison remains            |
| Censored exponential and Weibull survival fits                                                        | Implemented; not independently reference-verified | `src/stats/__tests__/parametricSurvival.test.ts`; closed-form exponential MLE, censored likelihood, Weibull boundary, AIC/BIC, and non-estimable group fixtures; external reference comparison remains            |
| Time-series trend, smoothing, ACF/PACF, and short-horizon forecasts                                   | Implemented; not independently reference-verified | `src/stats/__tests__/timeSeries.test.ts`; QR trend, gap-aware moving average, SES/Holt forecasts, lag correlations, and missing-series guards; external forecasting reference comparison remains                  |
| Power and sample size for Z, proportion, and Poisson tests                                            | Implemented; not independently reference-verified | `src/stats/__tests__/power.test.ts`; normal-tail formula, minimum-N search, equal two-group allocation, Poisson exposure, and invalid-input fixtures; noncentral-t/ANOVA and external reference checks remain     |
| Two-level full-factorial DOE                                                                          | Implemented; not independently reference-verified | `src/doe/__tests__/twoLevelFactorial.test.ts`; reproducible design, known A/B/AB effects, sums of squares, F tails, incomplete-design rejection; external DOE reference comparison remains                        |
| Nonparametric tests (Mann–Whitney, Kruskal–Wallis, sign, runs, Wilcoxon, Mood, Friedman)              | Selected Mann–Whitney U reference fixture passed  | `src/stats/__tests__/nonparametric.test.ts`; one U statistic has a SciPy comparison; rank-test approximations, p-values and other methods need independent fixtures.                                              |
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

The unit suite covers statistical calculations, graph data, worksheet operations and local workflows. This does not establish the requested 90% statistics coverage target. See the verification policy for the limited independent fixtures and tolerances.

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

MeanStat is a broad incremental implementation, not a claim of complete Minitab replacement parity. Minitab, R, NIST, and full-method external verification remain pending for most analyses. See `docs/verification.md` and the in-app registry for the limited scope of current reference evidence.

The KS implementation requires user-specified normal parameters; estimated-parameter Lilliefors correction is unfinished. The 500,000-row performance goal has not been benchmarked, and Plotly's graph chunk remains large. Session and workbook exports are browser-based and depend on the host browser supporting downloads. See [docs/verification.md](docs/verification.md) for status policy.

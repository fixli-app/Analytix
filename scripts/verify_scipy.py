import scipy.stats as stats

import json
import math
from pathlib import Path

import numpy as np
import scipy
from scipy.integrate import quad
from scipy.special import gammaln, ndtr


FIXTURE_PATH = (
    Path(__file__).resolve().parent.parent
    / "src"
    / "stats"
    / "__tests__"
    / "fixtures"
    / "t-test-scipy.json"
)


def check(name, expected, actual):
    if not math.isclose(expected, actual, rel_tol=1e-10, abs_tol=0.0):
        raise SystemExit(f"FAIL {name}: fixture={expected:.15g}, SciPy={actual:.15g}")
    print(f"PASS {name}")


def check_result(name, fixture, result, interval_result=None):
    check(f"{name} statistic", fixture["statistic"], result.statistic)
    check(f"{name} degrees of freedom", fixture["degreesOfFreedom"], result.df)
    check(f"{name} p-value", fixture["pValue"], result.pvalue)
    if interval_result is not None:
        interval = interval_result.confidence_interval(confidence_level=1 - fixture["alpha"])
        check(f"{name} confidence lower", fixture["confidenceInterval"][0], interval.low)
        check(f"{name} confidence upper", fixture["confidenceInterval"][1], interval.high)


fixtures = json.loads(FIXTURE_PATH.read_text(encoding="utf-8"))
one = fixtures["one"]
one_result = stats.ttest_1samp(one["values"], one["nullMean"])
check_result("one-sample", one, one_result, one_result)

one_tail = fixtures["oneTail"]
check_result("one-sample tail", one_tail, stats.ttest_1samp(one_tail["values"], 0))

welch = fixtures["welch"]
first = np.array(welch["first"], dtype=float)
second = np.array(welch["second"], dtype=float)
welch_result = stats.ttest_ind(first - welch["nullDifference"], second, equal_var=False)
welch_interval = stats.ttest_ind(first, second, equal_var=False)
check_result("Welch", welch, welch_result, welch_interval)

welch_tail = fixtures["welchTail"]
check_result(
    "Welch tail",
    welch_tail,
    stats.ttest_ind(one_tail["values"], welch_tail["second"], equal_var=False),
)

paired = fixtures["paired"]
first = np.array(paired["first"], dtype=float)
second = np.array(paired["second"], dtype=float)
paired_result = stats.ttest_rel(first - paired["nullDifference"], second, nan_policy="omit")
paired_interval = stats.ttest_rel(first, second, nan_policy="omit")
check_result("paired", paired, paired_result, paired_interval)

anova_path = FIXTURE_PATH.with_name("one-way-anova-scipy.json")
anova = json.loads(anova_path.read_text(encoding="utf-8"))
for name in ("unequal", "lowDf", "equal"):
    fixture = anova[name]
    groups = fixture["groups"]
    result = stats.f_oneway(*groups)
    check(f"ANOVA {name} F", fixture["fStatistic"], result.statistic)
    check(f"ANOVA {name} p-value", fixture["pValue"], result.pvalue)
    tukey = stats.tukey_hsd(*groups)
    interval = tukey.confidence_interval(confidence_level=0.95)
    interval90 = tukey.confidence_interval(confidence_level=0.9) if name == "unequal" else None
    if name == "lowDf":
        interval9999 = tukey.confidence_interval(confidence_level=0.9999)
        check("Tukey lowDf 99.99% lower", fixture["firstInterval9999"][0], interval9999.low[0, 1])
        check("Tukey lowDf 99.99% upper", fixture["firstInterval9999"][1], interval9999.high[0, 1])
    for pair, (first_index, second_index) in zip(fixture["pairs"], ((0, 1), (0, 2), (1, 2))):
        prefix = f"Tukey {name} {first_index}-{second_index}"
        check(f"{prefix} difference", pair["difference"], tukey.statistic[first_index, second_index])
        check(f"{prefix} p-value", pair["pValue"], tukey.pvalue[first_index, second_index])
        check(f"{prefix} 95% lower", pair["interval"][0], interval.low[first_index, second_index])
        check(f"{prefix} 95% upper", pair["interval"][1], interval.high[first_index, second_index])
        if interval90 is not None:
            check(f"{prefix} 90% lower", pair["interval90"][0], interval90.low[first_index, second_index])
            check(f"{prefix} 90% upper", pair["interval90"][1], interval90.high[first_index, second_index])

tail = anova["tail"]
tail_result = stats.f_oneway(*tail["groups"])
check("ANOVA tail F", tail["fStatistic"], tail_result.statistic)
check("ANOVA tail p-value", tail["pValue"], tail_result.pvalue)
tail_df = sum(len(group) for group in tail["groups"]) - len(tail["groups"])
check("Two-group Tukey tail", tail["pValue"], 2 * stats.t.sf(math.sqrt(tail_result.statistic), tail_df))

range_tail = anova["rangeTail"]
check(
    "Studentized-range tail",
    range_tail["pValue"],
    stats.studentized_range.sf(
        range_tail["q"], range_tail["groupCount"], range_tail["degreesOfFreedom"]
    ),
)


def integrated_range_tail(q, group_count, degrees_of_freedom):
    """Direct survival integration using SciPy normal tails and chi-square density."""
    def normal_range_tail(width):
        def integrand(minimum):
            tail = ndtr(-minimum)
            if tail == 0:
                return 0.0
            ratio = min(1.0, ndtr(-minimum - width) / tail)
            exceedance = (
                1.0 if ratio == 1 else -math.expm1((group_count - 1) * math.log1p(-ratio))
            )
            density = math.exp(-minimum * minimum / 2) / math.sqrt(2 * math.pi)
            return group_count * density * tail ** (group_count - 1) * exceedance

        return quad(
            integrand, -width / 2 - 12, 12, epsabs=1e-100, epsrel=1e-9, limit=200
        )[0]

    shape = degrees_of_freedom / 2

    def integrand(root_variance):
        if root_variance <= 0:
            return 0.0
        variance = root_variance * root_variance
        log_density = (
            (shape - 1) * math.log(variance) - variance / 2
            - shape * math.log(2) - gammaln(shape) + math.log(2 * root_variance)
        )
        return (
            normal_range_tail(q * root_variance / math.sqrt(degrees_of_freedom))
            * math.exp(log_density)
        )

    upper = math.sqrt(degrees_of_freedom + 20 * math.sqrt(2 * degrees_of_freedom) + 100)
    split = 12 * math.sqrt(degrees_of_freedom) / q
    return quad(integrand, 0, upper, points=[split], epsabs=1e-100, epsrel=1e-8, limit=200)[0]


for index, fixture in enumerate(anova["integratedRangeTails"]):
    check(
        f"Integrated studentized-range tail {index + 1}",
        fixture["pValue"],
        integrated_range_tail(fixture["q"], fixture["groupCount"], fixture["degreesOfFreedom"]),
    )

fixture = anova["integratedAnovaTail"]
groups = [np.arange(fixture["groupSize"], dtype=float) + offset for offset in fixture["offsets"]]
degrees_of_freedom = sum(len(group) for group in groups) - len(groups)
pooled_variance = sum(np.sum((group - np.mean(group)) ** 2) for group in groups) / degrees_of_freedom
q = abs(np.mean(groups[0]) - np.mean(groups[-1])) / math.sqrt(pooled_variance / len(groups[0]))
check(
    "Integrated three-group Tukey tail",
    fixture["pValue"],
    integrated_range_tail(q, len(groups), degrees_of_freedom),
)

contingency_path = FIXTURE_PATH.with_name("contingency-tables-scipy.json")
contingency_fixtures = json.loads(contingency_path.read_text(encoding="utf-8"))
for fixture in contingency_fixtures["cases"]:
    observed = np.asarray(fixture["observed"], dtype=float)
    result = stats.chi2_contingency(observed, correction=False)
    expected = result.expected_freq
    row_percent = observed / observed.sum(axis=1, keepdims=True)
    column_percent = observed / observed.sum(axis=0, keepdims=True)
    standardized_residual = (observed - expected) / np.sqrt(expected)
    prefix = f"Contingency {fixture['id']}"
    check(f"{prefix} statistic", fixture["statistic"], result.statistic)
    check(f"{prefix} degrees of freedom", fixture["degreesOfFreedom"], result.dof)
    check(f"{prefix} p-value", fixture["pValue"], result.pvalue)
    for row_index, row in enumerate(fixture["observed"]):
        check(
            f"{prefix} row total {row_index}",
            fixture["rowTotals"][row_index],
            observed[row_index].sum(),
        )
        for column_index, value in enumerate(row):
            cell_prefix = f"{prefix} cell {row_index},{column_index}"
            check(f"{cell_prefix} observed", value, observed[row_index, column_index])
            check(
                f"{cell_prefix} expected",
                fixture["expected"][row_index][column_index],
                expected[row_index, column_index],
            )
            check(
                f"{cell_prefix} row percent",
                fixture["rowPercent"][row_index][column_index],
                row_percent[row_index, column_index],
            )
            check(
                f"{cell_prefix} column percent",
                fixture["columnPercent"][row_index][column_index],
                column_percent[row_index, column_index],
            )
            check(
                f"{cell_prefix} standardized residual",
                fixture["standardizedResidual"][row_index][column_index],
                standardized_residual[row_index, column_index],
            )
    for column_index, total in enumerate(fixture["columnTotals"]):
        check(f"{prefix} column total {column_index}", total, observed[:, column_index].sum())
    check(f"{prefix} grand total", fixture["grandTotal"], observed.sum())

gof_path = FIXTURE_PATH.with_name("chi-square-gof-scipy.json")
gof_fixtures = json.loads(gof_path.read_text(encoding="utf-8"))
for fixture in gof_fixtures["cases"]:
    observed = np.asarray(fixture["observed"], dtype=float)
    expected = np.asarray(fixture["expected"], dtype=float)
    result = stats.chisquare(observed, f_exp=expected)
    prefix = f"Chi-square GOF {fixture['id']}"
    check(f"{prefix} statistic", fixture["statistic"], result.statistic)
    check(f"{prefix} degrees of freedom", fixture["degreesOfFreedom"], len(observed) - 1)
    check(f"{prefix} p-value", fixture["pValue"], result.pvalue)
    for index in range(len(observed)):
        check(f"{prefix} observed {index}", fixture["observed"][index], observed[index])
        check(f"{prefix} expected {index}", fixture["expected"][index], expected[index])

pearson_path = FIXTURE_PATH.with_name("pearson-correlation-scipy.json")
pearson_fixtures = json.loads(pearson_path.read_text(encoding="utf-8"))
for name, fixture in pearson_fixtures["cases"].items():
    pairs = [
        (first, second)
        for first, second in zip(fixture["first"], fixture["second"])
        if first is not None and second is not None
    ]
    first = np.asarray([pair[0] for pair in pairs], dtype=float)
    second = np.asarray([pair[1] for pair in pairs], dtype=float)
    result = stats.pearsonr(first, second)
    prefix = f"Pearson {name}"
    check(f"{prefix} count", fixture["count"], len(first))
    check(f"{prefix} correlation", fixture["correlation"], result.statistic)
    check(f"{prefix} covariance", fixture["covariance"], np.cov(first, second, ddof=1)[0, 1])
    statistic = (
        math.inf
        if abs(result.statistic) == 1
        else result.statistic * math.sqrt((len(first) - 2) / (1 - result.statistic**2))
    )
    if fixture["statistic"] is None:
        if not math.isinf(statistic):
            raise SystemExit(f"FAIL {prefix} statistic: expected infinity, got {statistic}")
        print(f"PASS {prefix} statistic")
    else:
        check(f"{prefix} statistic", fixture["statistic"], statistic)
    check(f"{prefix} degrees of freedom", fixture["degreesOfFreedom"], len(first) - 2)
    check(f"{prefix} p-value", fixture["pValue"], result.pvalue)
    interval = result.confidence_interval(confidence_level=1 - fixture["alpha"])
    check(f"{prefix} confidence lower", fixture["confidenceInterval"][0], interval.low)
    check(f"{prefix} confidence upper", fixture["confidenceInterval"][1], interval.high)

mann_whitney_path = FIXTURE_PATH.with_name("mann-whitney-scipy.json")
mann_whitney_fixtures = json.loads(mann_whitney_path.read_text(encoding="utf-8"))
for method_name in ("asymptotic", "exact"):
    method = "asymptotic" if method_name == "asymptotic" else "exact"
    for name, fixture in mann_whitney_fixtures[method_name].items():
        first = [value for value in fixture["first"] if value is not None]
        second = [value for value in fixture["second"] if value is not None]
        result = stats.mannwhitneyu(
            first,
            second,
            alternative="two-sided",
            method=method,
            use_continuity=True,
        )
        u_statistic = min(float(result.statistic), len(first) * len(second) - result.statistic)
        prefix = f"Mann-Whitney {method_name} {name}"
        check(f"{prefix} U", fixture["uStatistic"], u_statistic)
        check(f"{prefix} p-value", fixture["pValue"], result.pvalue)

print(
    f"SciPy {scipy.__version__} matches the shared reference values. "
    "Run the matching Vitest files to compare MeanStat with those same values."
)

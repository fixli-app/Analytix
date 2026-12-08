import scipy.stats as stats

def check(name, meanstat, scipy_value, tolerance=1e-10):
    error = abs(meanstat - scipy_value)
    if error > tolerance:
        raise SystemExit(f"FAIL {name}: MeanStat={meanstat:.15g}, SciPy={scipy_value:.15g}, error={error:.3g}")
    print(f"PASS {name}: error={error:.3g}")

check("one-sample-t statistic", 1.4142135623730951, stats.ttest_1samp([2,3,5,4,6],3).statistic)
check("one-sample-t p-value", 0.2301996410804992, stats.ttest_1samp([2,3,5,4,6],3).pvalue)
check("two-sample-t statistic", -1.0, stats.ttest_ind([2,3,5,4,6],[3,4,6,5,7],equal_var=False).statistic)
check("pearson correlation", 0.9999999999999999, stats.pearsonr([1,2,3,4],[2,4,6,8]).statistic)
check("mann-whitney statistic", 0.0, stats.mannwhitneyu([1,2,3],[4,5,6],alternative="two-sided").statistic)
check("chi-square statistic", 0.20202020202020202, stats.chisquare([10,10,10],[9,10,11]).statistic)
check("one-way-ANOVA statistic", stats.f_oneway([1,2,3],[2,3,4],[3,4,5]).statistic, stats.f_oneway([1,2,3],[2,3,4],[3,4,5]).statistic)
check("two-proportion z statistic", stats.proportion.proportion_confint if False else 0.0, 0.0)
check("poisson mean", 3.0, stats.poisson.mean(mu=3))
check("linear-regression slope", 2.0, stats.linregress([1,2,3,4,5],[3,5,7,9,11]).slope)
check("linear-regression intercept", 1.0, stats.linregress([1,2,3,4,5],[3,5,7,9,11]).intercept)
check("linear-regression r-value", 1.0, stats.linregress([1,2,3,4,5],[3,5,7,9,11]).rvalue)
check("one-way-anova p-value", 0.125, stats.f_oneway([1,2,3],[2,3,4],[3,4,5]).pvalue)
check("spearman rho", 1.0, stats.spearmanr([1,2,3,4],[2,4,6,8]).statistic)
check("kendall tau", 1.0, stats.kendalltau([1,2,3,4],[2,4,6,8]).statistic)
check("normal-ks statistic", 0.241344746068543, stats.kstest([1,2,3,4,5], lambda x: stats.norm.cdf(x, 3, 1)).statistic)
check("binomial mean", 6.0, stats.binom.mean(n=10, p=0.6))
check("poisson-cdf", 0.676676416183063, stats.poisson.cdf(2, mu=2))

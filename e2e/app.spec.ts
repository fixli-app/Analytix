import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

async function createWorkbook(page: import('@playwright/test').Page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await expect(page.getByRole('navigation', { name: 'Main menu' })).toBeVisible()
}

test('opens on the project home and creates a workbook', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/MeanStat/)
  await expect(
    page.getByRole('heading', { name: 'Make the next decision with clearer data.' }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Open project' })).toBeVisible()
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await expect(page.locator('.brand img')).toHaveAttribute('src', '/meanstat-icon.svg')
  await expect(page.getByRole('navigation', { name: 'Main menu' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Statistics' })).toBeVisible()
})

test('shows install guidance on the project home', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Install app' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Install MeanStat' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Done' })).toBeVisible()
})

test('adds multiple graphs from one dataset to the dashboard', async ({ page }, testInfo) => {
  if (!testInfo.project.name.includes('desktop')) {
    test.skip(true, 'Desktop dashboard canvas smoke flow.')
  }
  await page.goto('/')
  await page.getByRole('button', { name: /Browse datasets/ }).click()
  await page.getByRole('button', { name: 'Load dataset' }).click()

  await page.keyboard.press('Control+k')
  const search = page.locator('.command-palette-search input')
  await search.fill('Create graph')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Create graph/ })
    .click()

  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('button', { name: 'Add and continue' }).click()
  await page.getByRole('combobox', { name: 'Graph type' }).selectOption('boxplot')
  await page.getByRole('button', { name: 'Add and continue' }).click()
  await page.getByRole('button', { name: 'Close dialog' }).click()

  await page.locator('.nav-item').filter({ hasText: 'Dashboard' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.locator('.dashboard-block-chart')).toHaveCount(2)
  const downloadPromise = page.waitForEvent('download')
  await page.locator('.dashboard-powerbi-toolbar').getByRole('button', { name: 'Export' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toBe('meanstat-dashboard.json')
  await page
    .locator('.dashboard-powerbi-toolbar')
    .getByRole('button', { name: 'Create graph' })
    .click()
  await expect(page.getByRole('dialog', { name: 'Create graph' })).toBeVisible()
  await page.locator('.graph-dialog').getByRole('button', { name: 'Close dialog' }).click()

  await page.locator('.dashboard-powerbi-toolbar').getByRole('button', { name: 'Slicer' }).click()
  await expect(page.locator('.dashboard-block-slicer')).toHaveCount(1)
  await page.locator('.dashboard-powerbi-toolbar').getByRole('button', { name: 'What-If' }).click()
  await expect(page.locator('.dashboard-block-whatIf')).toHaveCount(1)

  await page.getByRole('button', { name: 'Model' }).click()
  await expect(page.getByText('Data model')).toBeVisible()
  await page.getByRole('checkbox', { name: 'Mobile report layout' }).check()

  const firstChart = page.locator('.dashboard-block-chart').first()
  const firstHandle = firstChart.getByRole('button', { name: /^Move block 1$|^Flytta block 1$/ })
  const handleBox = await firstHandle.boundingBox()
  expect(handleBox).not.toBeNull()
  if (handleBox) {
    await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2)
    await page.mouse.down()
    await page.mouse.move(handleBox.x + 140, handleBox.y + 80, { steps: 8 })
    await page.mouse.up()
  }
  await expect(firstChart).toBeVisible()

  const color = firstChart.locator('input[type="color"]')
  await color.fill('#e16d4c')
  await expect(color).toHaveValue('#e16d4c')

  await page.getByRole('button', { name: 'Add text' }).click()
  await expect(page.locator('.dashboard-block-text')).toHaveCount(1)
  await page.getByRole('textbox', { name: /Text title|Texttitel/ }).fill('My finding')
  await page
    .getByRole('textbox', { name: /Dashboard text|Dashboardtext/ })
    .fill('This text is placed anywhere on the dashboard.')
})

test('opens category-specific method popups from Home', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('button', { name: /Statistical methods/ }).click()
  await expect(page.getByRole('heading', { name: 'Statistical methods' })).toBeVisible()
  await expect(page.getByText('One-sample t-test')).toBeVisible()
  await expect(page.getByText('Linear regression')).toBeVisible()
  await page.getByRole('button', { name: 'Close dialog' }).click()

  await page.getByRole('button', { name: /Quality & MSA/ }).click()
  await expect(page.getByRole('heading', { name: 'Quality & MSA' })).toBeVisible()
  await expect(page.getByText('Process capability')).toBeVisible()
  await expect(page.getByText('Gage R&R')).toBeVisible()
  await page.getByRole('button', { name: 'Close dialog' }).click()

  await page.getByRole('button', { name: /DOE & time series/ }).click()
  await expect(page.getByRole('heading', { name: 'DOE & time series' })).toBeVisible()
  await expect(page.getByText('Two-level factorial')).toBeVisible()
  await expect(page.getByText('Time series analysis')).toBeVisible()
  await page.getByRole('button', { name: 'Close dialog' }).click()

  await expect(page.getByRole('button', { name: 'Create a workbook' })).toBeVisible()
})

test('starts a workbook from a method popup row', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Statistical methods/ }).click()
  await page.getByRole('button', { name: /One-sample t-test/ }).click()

  await expect(page.getByRole('heading', { name: 'One-sample t-test' })).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'New project' }).or(page.getByText('New project')),
  ).toBeVisible()
})

test('opens purpose cards as popups while staying on Home', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('button', { name: /Analyze data/ }).click()
  await expect(page.getByRole('heading', { name: 'Analysis decision guide' })).toBeVisible()
  await page.getByRole('button', { name: 'Close dialog' }).click()

  await page.getByRole('button', { name: /Improve quality/ }).click()
  await expect(page.getByRole('heading', { name: 'Quality toolkit' })).toBeVisible()
  await page.getByRole('button', { name: 'Close dialog' }).click()

  await page.getByRole('button', { name: /Visualize and share/ }).click()
  await expect(page.getByRole('heading', { name: 'Create graph' })).toBeVisible()
  await page.getByRole('button', { name: 'Close dialog' }).click()

  await expect(page.getByRole('button', { name: 'Create a workbook' })).toBeVisible()
})

test('shows purpose-led onboarding and decision guide', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Analyze data')).toBeVisible()
  await expect(page.getByText('Improve quality')).toBeVisible()
  await expect(page.getByText('Visualize and share')).toBeVisible()
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await expect(page.getByRole('button', { name: 'Help me choose an analysis' })).toBeVisible()
  await page.getByRole('button', { name: 'Help me choose an analysis' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByText('START HERE')).toBeVisible()
  await expect(page.getByText('Two-sample Welch t-test')).toBeVisible()
})

test('opens an analysis in a polished result canvas', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.keyboard.press('Control+k')
  const search = page.locator('.command-palette-search input')
  await search.fill('One-sample t')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /One-sample t|1-urvals t-test/i })
    .click()

  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.locator('.dialog-heading')).toHaveCSS('padding-bottom', '16px')
  await expect(page.locator('.dialog-actions')).toBeVisible()
})

test('opens Quality Studio in a spacious popup', async ({ page }, testInfo) => {
  if (!testInfo.project.name.includes('desktop')) test.skip()
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.keyboard.press('Control+k')
  const search = page.locator('.command-palette-search input')
  await search.fill('Quality toolkit')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Quality toolkit/ })
    .click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByRole('button', { name: /How to choose a quality tool/ })).toBeVisible()
  await expect(page.getByRole('tab', { name: /DMAIC|Define/ }).first()).toBeVisible()
})

test('opens one-way ANOVA quick guide', async ({ page }, testInfo) => {
  if (!testInfo.project.name.includes('desktop')) {
    test.skip(true, 'Desktop quality guide smoke flow.')
  }
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.keyboard.press('Control+k')
  const search = page.locator('.command-palette-search input')

  await search.fill('One-way ANOVA')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /One-way ANOVA/ })
    .click()
  await expect(page.getByRole('button', { name: /How to use one-way ANOVA/ })).toBeVisible()
  await page.getByRole('button', { name: /How to use one-way ANOVA/ }).click()
  await expect(
    page.locator('.quick-guide-panel').getByText(/Choose the numeric measurement/),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Cancel' }).click()
})

test('uses the Innovation Studio Express route end to end', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Innovation Studio', { exact: true }).click()

  await expect(page.getByText('Click through')).toBeVisible()
  await page.getByRole('button', { name: /Improve Make useful performance better/ }).click()
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.getByText('What do you want to change?')).toBeVisible()
  await page.getByRole('button', { name: /Reduce cost/ }).click()
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.getByText('Recommended route')).toBeVisible()
  await expect(page.locator('.innovation-express-result-hero')).toBeVisible()
  await expect(page.locator('.innovation-express-alternatives-grid button')).toHaveCount(4)
  await expect(page.getByText(/Selected from 4 smart alternatives/)).toBeVisible()
  await page.locator('.innovation-express-alternatives-grid button').nth(1).click()
  await expect(page.locator('.innovation-express-alternatives-grid button').nth(1)).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.getByRole('button', { name: /Continue to test plan/ }).click()
  await expect(page.getByText('Plan an experiment')).toBeVisible()
})

test('keeps mobile Innovation Studio phases compact and Principles scrollable', async ({
  page,
}, testInfo) => {
  if (!testInfo.project.name.includes('mobile')) test.skip()
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Innovation Studio', { exact: true }).click()
  await page.getByRole('button', { name: /Principles/ }).click()

  const rail = page.locator('.innovation-phase-list')
  const railBox = await rail.boundingBox()
  expect(railBox).not.toBeNull()
  if (railBox) expect(railBox.height).toBeLessThanOrEqual(84)

  const section = page.locator('.innovation-workbench-main > section').first()
  const dimensions = await section.evaluate((element) => ({
    scrollHeight: element.scrollHeight,
    clientHeight: element.clientHeight,
  }))
  expect(dimensions.scrollHeight).toBeGreaterThan(dimensions.clientHeight)

  await section.evaluate((element) => {
    element.scrollTop = element.scrollHeight
  })
  await expect(page.locator('.innovation-principle-grid button').last()).toBeVisible()
})

test('creates a local Innovation portfolio idea', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Innovation portfolio', { exact: true }).click()

  await expect(page.getByText('Capture, rank and move ideas forward')).toBeVisible()
  await page.getByRole('textbox', { name: 'Title' }).fill('Reduce packaging waste')
  await page
    .getByRole('textbox', { name: 'Description' })
    .fill('Reduce disposable packaging while preserving protection.')
  await page.getByRole('button', { name: /Add to portfolio/ }).click()

  await expect(page.getByText('Reduce packaging waste')).toBeVisible()
  await expect(page.getByText('1 ideas')).toBeVisible()
  await page.getByRole('textbox', { name: 'Signal or technology' }).fill('Solid-state battery')
  await page.getByRole('textbox', { name: 'Source' }).fill('Industry report')
  await page.getByRole('button', { name: /Add signal/ }).click()
  await expect(page.getByText('1 signals')).toBeVisible()
  await expect(page.getByText('Solid-state battery')).toBeVisible()
  await page.getByRole('button', { name: 'Advance' }).click()
  await expect(page.getByRole('article').getByText('Select', { exact: true }).first()).toBeVisible()
})

test('serves SEO fallback and social metadata without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto('/')
  await expect(
    page.getByRole('heading', { name: 'Make the next decision with clearer data.' }),
  ).toBeVisible()
  await expect(
    page.getByText(/local-first statistical analysis and quality application/i),
  ).toBeVisible()
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    '/meanstat-og.png',
  )
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /MeanStat/)
  await expect(page).toHaveTitle(/MeanStat: Statistical Analysis.*Quality Software/)
  await expect(page.getByRole('heading', { name: 'Frequently asked questions' })).toBeVisible()
  await expect(page.getByText(/What statistical analyses does MeanStat provide\?/i)).toBeVisible()
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(2)
  await context.close()
})

test('shows live contingency preview before chi-square run', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Browse datasets/ }).click()
  await page
    .getByRole('dialog', { name: 'Sample datasets' })
    .getByLabel('Dataset')
    .selectOption('chi-square-independence')
  await page.getByRole('button', { name: 'Load dataset' }).click()
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('Contingency table')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Contingency table/i })
    .click()
  await expect(page.getByText('Live preview')).toBeVisible()
  await expect(page.getByText(/complete observations/)).toBeVisible()
})

test('opens binary logistic regression controls', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Browse datasets/ }).click()
  await page
    .getByRole('dialog', { name: 'Sample datasets' })
    .getByLabel('Dataset')
    .selectOption('logistic-regression')
  await page.getByRole('button', { name: 'Load dataset' }).click()
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('Generalized regression')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Generalized regression/i })
    .click()

  await expect(page.getByRole('heading', { name: 'Generalized regression' })).toBeVisible()
  const dialog = page.getByRole('dialog', { name: 'Generalized regression' })
  await expect(dialog.getByText('Binary response (0/1)')).toBeVisible()
  await expect(dialog.getByText('Predictors')).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Fit model' })).toBeVisible()
})

test('diagnoses and imputes missing data', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Data', exact: true }).click()
  await page.getByRole('menuitem', { name: /Missing data/i }).click()

  await expect(page.getByRole('heading', { name: 'Missing data' })).toBeVisible()
  await expect(page.getByText('Complete cases')).toBeVisible()
  await expect(page.getByText(/Missing data|Missing columns/i).first()).toBeVisible()
  await expect(page.locator('.missing-data-table')).toBeVisible()
  await expect(page.getByRole('button', { name: 'All missing columns' })).toBeVisible()
  await page.getByRole('button', { name: 'All missing columns' }).click()
  await expect(page.getByRole('button', { name: /Apply to all columns/i })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Selected column' })).toBeVisible()
})

test('uses formula bar and selects worksheet rows and columns', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()

  const formula = page.getByRole('textbox', { name: 'Active cell formula' })
  await expect(formula).toBeVisible()
  await formula.fill('=2+3')
  await formula.press('Enter')

  await expect(page.locator('.data-table input.cell-input').first()).toHaveValue('5')

  const header = page.locator('.data-column-header').first()
  const name = page.locator('.column-name').first()
  const type = page.locator('.column-type').first()
  await expect(header).toBeVisible()
  await expect(name).toBeVisible()
  await expect(type).toBeVisible()
  const headerBox = await header.boundingBox()
  const nameBox = await name.boundingBox()
  const typeBox = await type.boundingBox()
  if (headerBox && nameBox && typeBox) {
    expect(nameBox.x).toBeGreaterThanOrEqual(headerBox.x)
    expect(nameBox.x + nameBox.width).toBeLessThanOrEqual(headerBox.x + headerBox.width)
    expect(typeBox.y).toBeGreaterThanOrEqual(nameBox.y + nameBox.height)
  }

  const rowButton = page.getByRole('button', { name: 'Select row 1' })
  await rowButton.click()
  await expect(page.locator('.data-table td.cell.selected').first()).toBeAttached()

  await page.locator('.column-label').first().click()
  await expect(page.locator('.data-table td.cell.selected').first()).toBeAttached()
})

test('browses all 937 Innovation illustrations with load more', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByRole('menuitem', { name: 'Innovation Studio' }).click()
  await page.getByRole('button', { name: /Principles/ }).click()
  await page.getByRole('button', { name: 'All 937' }).click()
  await expect(page.getByText(/Showing 24 of 937/)).toBeVisible()
  await expect(page.locator('.innovation-illustration-grid > button')).toHaveCount(24)
  await page.getByRole('button', { name: /Load 24 more/ }).click()
  await expect(page.getByText(/Showing 48 of 937/)).toBeVisible()
  await expect(page.locator('.innovation-illustration-grid > button')).toHaveCount(48)
})

test('opens Innovation Studio from Creative solutions', async ({ page }, testInfo) => {
  if (!testInfo.project.name.includes('desktop')) {
    test.skip(true, 'Desktop Innovation Studio smoke flow.')
  }
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByRole('menuitem', { name: 'Innovation Studio' }).click()
  await expect(page.getByText('Turn a problem into a testable idea')).toBeVisible()
  await expect(page.getByRole('button', { name: /How to use Innovation Studio/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Reduce changeover time/ })).toBeVisible()
  await page.getByRole('button', { name: /Reduce changeover time/ }).click()
  await expect(page.getByLabel('Project title')).toHaveValue('Reduce changeover time')
  await expect(
    page.locator('.innovation-phase-list').getByText('06', { exact: true }),
  ).toBeVisible()
  await page.getByRole('button', { name: /Contradiction/ }).click()
  await expect(page.getByText('Understand the system')).toBeVisible()
  await expect(page.getByLabel('Contradiction diagram')).toBeVisible()
  await page.getByRole('button', { name: 'Next phase' }).click()
  await expect(page.getByText('Explore principles')).toBeVisible()
  await page.getByPlaceholder('Search name, prompt, or example').fill('Segmentation')
  await expect(
    page.locator('.innovation-principle-grid').getByText('Segmentation', { exact: true }),
  ).toBeVisible()
  const previousButton = page.getByRole('button', { name: 'Previous' })
  const nextButton = page.getByRole('button', { name: 'Next phase' })
  await expect(previousButton).toBeVisible()
  await expect(nextButton).toBeVisible()
  const previousBox = await previousButton.boundingBox()
  const nextBox = await nextButton.boundingBox()
  expect(previousBox).not.toBeNull()
  expect(nextBox).not.toBeNull()
  if (previousBox && nextBox) {
    expect(Math.abs(previousBox.y - nextBox.y)).toBeLessThanOrEqual(2)
  }
  await page.getByPlaceholder('Search name, prompt, or example').fill('')
  await page.getByRole('button', { name: 'All 937' }).click()
  await expect(page.getByText(/Showing 24 of 937/)).toBeVisible()
  await expect(page.locator('.innovation-illustration-grid > button')).toHaveCount(24)
  await page.getByRole('button', { name: /Load 24 more/ }).click()
  await expect(page.getByText(/Showing 48 of 937/)).toBeVisible()
  await expect(page.locator('.innovation-illustration-grid > button')).toHaveCount(48)
  await page.getByPlaceholder(/Try vibration, heat pipe/).fill('Active noise suppression')
  await expect(page.getByText('Active noise suppression', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: /Active noise suppression/ }).click()
  await expect(page.getByRole('heading', { name: 'Active noise suppression' })).toBeVisible()
  await expect(page.getByLabel('Why this matches')).toBeVisible()
  await page.getByRole('button', { name: /Back to library/ }).click()
  await page.getByRole('button', { name: 'Generate concepts' }).click()
  await expect(page.getByText('OPTION 1')).toBeVisible()
  await expect(page.getByText('OPTION 2')).toBeVisible()
  await expect(page.getByText('OPTION 3')).toBeVisible()
  await page.getByRole('button', { name: 'Promote to experiment' }).first().click()
  const principleSection = page
    .getByRole('heading', { name: 'Explore principles' })
    .locator('..')
    .locator('..')
  await principleSection.evaluate((element) => {
    element.scrollTop = element.scrollHeight
  })
  await expect(page.locator('.innovation-principle-grid button').last()).toBeAttached()
  await page.getByRole('button', { name: 'Next phase' }).click()
  await expect(page.getByText('Identify resources')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Substance', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Next phase' }).click()
  await expect(page.getByText('Plan an experiment')).toBeVisible()
  await expect(page.getByText('Failure mode')).toBeVisible()
  await expect(page.getByLabel('Test plan')).toContainText('Create a small test')
})

test('opens quality toolkit quick guide', async ({ page }, testInfo) => {
  if (!testInfo.project.name.includes('desktop')) {
    test.skip(true, 'Desktop quality guide smoke flow.')
  }
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.keyboard.press('Control+k')
  const search = page.locator('.command-palette-search input')
  await search.fill('Quality toolkit')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Quality toolkit/ })
    .click()
  await expect(page.getByRole('button', { name: /How to choose a quality tool/ })).toBeVisible()
  await page.getByRole('button', { name: /How to choose a quality tool/ }).click()
  await expect(
    page.locator('.quick-guide-panel').getByText(/Choose the process or problem/),
  ).toBeVisible()
})

test('opens quick guides for analysis, graphs, and creative tools', async ({ page }, testInfo) => {
  if (!testInfo.project.name.includes('desktop')) {
    test.skip(true, 'Desktop quick guide smoke flow.')
  }
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.keyboard.press('Control+k')
  const search = page.locator('.command-palette-search input')

  await search.fill('One-sample t')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /One-sample t/ })
    .click()
  await page.getByRole('button', { name: /How to run this test/ }).click()
  await expect(page.getByText('Choose one numeric column')).toBeVisible()
  await page.getByRole('button', { name: 'Close quick guide' }).click()
  await page.getByRole('button', { name: 'Cancel' }).click()

  await page.keyboard.press('Control+k')
  await search.fill('Create graph')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Create graph/ })
    .click()
  await page.getByRole('button', { name: /How to create a useful graph/ }).click()
  await expect(page.locator('.quick-guide-panel').getByText(/Choose a graph type/)).toBeVisible()
  await page.getByRole('button', { name: 'Close quick guide' }).click()
  await page.getByRole('button', { name: 'Cancel' }).click()

  await page.keyboard.press('Control+k')
  await search.fill('Flowchart')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Flowchart/ })
    .click()
  await page.getByRole('button', { name: /New diagram/ }).click()
  await expect(page.getByText('Quick start')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Choose a template' })).toBeVisible()
})

test('creates a Mind Map from the New template picker', async ({ page }, testInfo) => {
  if (!testInfo.project.name.includes('desktop')) {
    test.skip(true, 'Desktop creative editor smoke flow.')
  }
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.keyboard.press('Control+k')
  const search = page.locator('.command-palette-search input')
  await search.fill('Flowchart')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Flowchart|Flödesschema/i })
    .click()

  await expect(page.locator('.flow-editor-shell')).toBeVisible()
  await page.getByRole('button', { name: /Nytt diagram|New diagram/ }).click()
  await expect(page.locator('.creative-template-picker')).toBeVisible()
  await page.getByRole('button', { name: 'Mind map' }).click()
  await expect(page.locator('.creative-template-picker')).not.toBeVisible()
  await expect(page.locator('.react-flow__node')).toHaveCount(5)
  await expect(page.locator('.react-flow__edge')).toHaveCount(4)
})

test('loads sample data and can continue it from home', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Browse datasets/ }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('button', { name: 'Load dataset' }).click()
  await expect(page.getByRole('navigation', { name: 'Main menu' })).toBeVisible()
  await page.getByRole('link', { name: 'MeanStat home' }).click()
  await expect(page.getByRole('button', { name: /Continue/ })).toBeVisible()
  await page.getByRole('button', { name: /Continue/ }).click()
  await expect(page.getByRole('navigation', { name: 'Main menu' })).toBeVisible()
})

test('loads workbook and exposes main menu', async ({ page }) => {
  await createWorkbook(page)
  await expect(page).toHaveTitle(/MeanStat/)
  await expect(page.getByRole('button', { name: 'Statistics' })).toBeVisible()
})

test('searching MSA discovers every measurement-system analysis grouped by menu', async ({
  page,
}) => {
  await createWorkbook(page)
  await page.keyboard.press('Control+k')
  const search = page.locator('.command-palette-search input')
  await expect(search).toBeVisible()
  await search.fill('MSA')

  const results = page.locator('.command-palette-results')
  await expect(results.getByRole('heading', { name: 'Quality' })).toBeVisible()
  await expect(results.getByRole('option', { name: /Gage R&R/ })).toBeVisible()
  await expect(results.getByRole('option', { name: /Type 1 Gage/ })).toBeVisible()
  await expect(results.getByRole('option', { name: /Agreement/ })).toBeVisible()
  await expect(results.getByRole('option')).toHaveCount(3)
})

test('publishes the requested browser title and branded metadata', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('MeanStat - Statistical Analysis & Quality Tools')
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    /local-first statistical analysis/i,
  )
  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute(
    'href',
    '/meanstat-icon.svg',
  )
  const manifest = await page.evaluate(async () => {
    const response = await fetch('/manifest.webmanifest')
    return response.json()
  })
  expect(manifest.name).toBe('MeanStat')
  expect(manifest.description).toContain('Statistical Analysis & Quality Tools')
  expect(manifest.display).toBe('standalone')
  expect(manifest.icons).toContainEqual(
    expect.objectContaining({ src: '/meanstat-icon-192.png', sizes: '192x192' }),
  )
  expect(manifest.icons).toContainEqual(
    expect.objectContaining({ src: '/meanstat-icon-512.png', sizes: '512x512' }),
  )
  await expect(page.locator('.home-brand img')).toHaveAttribute('src', '/meanstat-icon.svg')
  await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute(
    'content',
    'yes',
  )
})

test('passes automated WCAG A and AA checks', async ({ page }, testInfo) => {
  if (!testInfo.project.name.includes('desktop')) test.skip()
  await page.addInitScript(() => localStorage.setItem('meanstat-theme', 'light'))
  await page.goto('/')
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  if (results.violations.length > 0) {
    console.log(
      results.violations.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        targets: violation.nodes.map((node) => node.target),
        contrast: violation.nodes.map((node) => node.any?.[0]?.data).filter(Boolean),
      })),
    )
  }
  expect(results.violations).toEqual([])
})

test('opens spacious Settings and changes appearance', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('Settings')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Settings/i })
    .click()

  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('heading', { name: 'Settings' })).toBeVisible()
  await expect(dialog.getByRole('button', { name: /Light/i })).toBeVisible()
  await expect(dialog.getByRole('button', { name: /Dark/i })).toBeVisible()
  await dialog.getByRole('button', { name: /Dark/i }).click()
  await expect(dialog.getByRole('button', { name: /Dark/i })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})

test('keeps standard popups spacious and within the viewport', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.keyboard.press('Control+k')
  const search = page.locator('.command-palette-search input')
  await search.fill('One-sample t')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /One-sample t/ })
    .click()

  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  const box = await dialog.boundingBox()
  expect(box).not.toBeNull()
  if (box) {
    const viewport = page.viewportSize()
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.y).toBeGreaterThanOrEqual(0)
    if (viewport) {
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width)
      expect(box.y + box.height).toBeLessThanOrEqual(viewport.height)
    }
  }
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeVisible()
})

test('has no page-level horizontal overflow at mobile width', async ({ page }, testInfo) => {
  if (!testInfo.project.name.includes('mobile')) test.skip()
  await page.goto('/')
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    body: document.body.scrollWidth,
    document: document.documentElement.scrollWidth,
  }))
  expect(dimensions.body).toBeLessThanOrEqual(dimensions.viewport)
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport)
})

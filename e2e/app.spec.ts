import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

async function createWorkbook(page: import('@playwright/test').Page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await expect(page.getByRole('navigation', { name: 'Main menu' })).toBeVisible()
}

test('opens the app without requesting external resources', async ({ page }) => {
  const externalRequests: string[] = []
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.protocol.startsWith('http') && url.origin !== 'http://127.0.0.1:4173') {
      externalRequests.push(url.origin)
      await route.abort()
    } else {
      await route.continue()
    }
  })
  await createWorkbook(page)
  await page.waitForLoadState('networkidle')
  expect(externalRequests).toEqual([])
})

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

test('does not show offline availability status in development', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.offline-status')).toHaveCount(0)
})

test('creates a fractional factorial worksheet and exposes its alias structure', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('Two-level factorial')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Two-level factorial/ })
    .click()

  const dialog = page.getByRole('dialog', { name: 'Two-level factorial DOE' })
  await dialog.getByLabel('Design type').selectOption('fractional')
  await dialog.getByLabel('Number of factors').selectOption('4')
  await dialog.getByRole('button', { name: 'Create worksheet' }).click()

  const result = page.getByRole('region', { name: 'Fractional factorial design result' })
  await expect(result).toBeVisible()
  await expect(result).toContainText('Resolution')
  await expect(result).toContainText('D = A*B*C')
  await expect(result).toContainText('I = A*B*C*D')
  await expect(result).toContainText('A aliased with B*C*D')
  await expect(page.locator('.session-panel .result-verification summary')).toHaveText(
    'Unverified analysis',
  )
  await expect(page.locator('.sheet-footer')).toContainText('8 rows')
})

test('screens main-effect aliases from a fractional DOE worksheet', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('Two-level factorial')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Two-level factorial/ })
    .click()

  const creationDialog = page.getByRole('dialog', { name: 'Two-level factorial DOE' })
  await creationDialog.getByLabel('Design type').selectOption('fractional')
  await creationDialog.getByLabel('Number of factors').selectOption('4')
  await creationDialog.getByRole('button', { name: 'Create worksheet' }).click()

  const cells = page.locator('.data-table input.cell-input')
  await expect(cells).toHaveCount(56)
  for (let run = 0; run < 8; run += 1) {
    const factorA = Number(await cells.nth(run * 7 + 2).inputValue())
    await cells.nth(run * 7 + 6).fill(String(10 + 2 * factorA))
  }

  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('Two-level factorial')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Two-level factorial/ })
    .click()
  const analysisDialog = page.getByRole('dialog', { name: 'Two-level factorial DOE' })
  await analysisDialog.getByRole('tab', { name: 'Analyze design' }).click()
  await analysisDialog.getByLabel('Analysis method').selectOption('fractional')
  await analysisDialog.getByLabel('Response column').selectOption('C7')
  await expect(analysisDialog.getByRole('checkbox', { name: 'C2 · RunOrder' })).not.toBeChecked()
  for (const factor of ['C3 · A', 'C4 · B', 'C5 · C', 'C6 · D']) {
    await analysisDialog.getByRole('checkbox', { name: factor }).check()
  }
  await analysisDialog.getByRole('button', { name: 'Run fractional screening' }).click()

  const result = page.getByRole('region', { name: 'Fractional DOE results' })
  await expect(result).toBeVisible()
  await expect(result).toContainText('A = B*C*D')
  await expect(result).toContainText('no p-values are computed')
  await expect(page.locator('.session-panel .result-verification summary')).toHaveText(
    'Unverified analysis',
  )
  await page.locator('.session-panel').getByRole('button', { name: 'Report', exact: true }).click()
  const report = page.getByRole('dialog', { name: 'Report builder' })
  await expect(report).toContainText('Fractional DOE alias contrasts')
  await expect(report).toContainText('A = B*C*D: coefficient 2, effect 4')
  await expect(report).toContainText(
    'No p-values computed; contrasts are descriptive and alias-confounded.',
  )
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

test('loads Quality Studio on demand with an accessible loading status', async ({
  page,
}, testInfo) => {
  if (!testInfo.project.name.includes('desktop')) test.skip()
  let qualityModuleRequested = false
  page.on('request', (request) => {
    if (request.url().includes('/src/dialogs/QualityStudioDialog.tsx')) {
      qualityModuleRequested = true
    }
  })
  await page.route('**/src/dialogs/QualityStudioDialog.tsx*', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 150))
    await route.continue()
  })
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  expect(qualityModuleRequested).toBe(false)
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.keyboard.press('Control+k')
  const search = page.locator('.command-palette-search input')
  await search.fill('Quality toolkit')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Quality toolkit/ })
    .click()
  await expect(page.getByRole('status')).toContainText('Loading tool…')
  await expect(page.getByRole('dialog')).toBeVisible()
  expect(qualityModuleRequested).toBe(true)
  await expect(page.getByRole('button', { name: /How to choose a quality tool/ })).toBeVisible()
  await expect(page.getByRole('tab', { name: /DMAIC|Define/ }).first()).toBeVisible()
  await expect(page.getByText('Problem statement and scope')).toBeVisible()
  await expect(page.getByText('Customer requirements / VOC')).toBeVisible()
  const accessibility = await new AxeBuilder({ page })
    .include('[role="dialog"]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(accessibility.violations).toEqual([])
})

test('shows English labels and defaults throughout the quality toolkit', async ({ page }) => {
  test.setTimeout(90_000)
  await createWorkbook(page)
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('Quality toolkit')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Quality toolkit/ })
    .click()

  const categories = page.getByRole('group', { name: 'Quality tool categories' })
  const tabs = page.getByRole('tablist', { name: 'Quality tools' }).getByRole('tab')
  let total = 0
  for (const category of ['Define', 'Measure', 'Analyze', 'Improve', 'Control']) {
    await categories.getByRole('button', { name: category }).click()
    const count = await tabs.count()
    expect(count).toBeGreaterThan(0)
    expect(count).toBeLessThanOrEqual(7)
    total += count
    for (let index = 0; index < count; index += 1) {
      await tabs.nth(index).click()
      const panel = page.locator('.quality-tool-content')
      await expect(panel).not.toContainText(/[åäöÅÄÖ]/)
      const fields = await panel.locator('input, textarea, select').evaluateAll((elements) =>
        elements.flatMap((element) => {
          const field = element as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
          return [field.value, field.getAttribute('aria-label'), field.getAttribute('placeholder')]
        }),
      )
      expect(fields.filter((value) => value && /[åäöÅÄÖ]/.test(value))).toEqual([])
    }
  }
  expect(total).toBe(25)
})

test('navigates grouped quality tools with the keyboard without losing work', async ({ page }) => {
  await createWorkbook(page)
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('Quality toolkit')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Quality toolkit/ })
    .click()
  const tabs = page.getByRole('tablist', { name: 'Quality tools' })
  await tabs.getByRole('tab', { name: 'DMAIC phase' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(tabs.getByRole('tab', { name: 'SIPOC' })).toBeFocused()
  await expect(tabs.getByRole('tab', { name: 'SIPOC' })).toHaveAttribute('aria-selected', 'true')
  await page.getByLabel('Suppliers').fill('Local supplier')
  await page
    .getByRole('group', { name: 'Quality tool categories' })
    .getByRole('button', { name: 'Analyze' })
    .click()
  await expect(tabs.getByRole('tab', { name: 'Ishikawa' })).toHaveAttribute('aria-selected', 'true')
  await page
    .getByRole('group', { name: 'Quality tool categories' })
    .getByRole('button', { name: 'Define' })
    .click()
  await tabs.getByRole('tab', { name: 'SIPOC' }).click()
  await expect(page.getByLabel('Suppliers')).toHaveValue('Local supplier')
  const accessibility = await new AxeBuilder({ page })
    .include('.quality-categories')
    .include('.quality-tool-tabs')
    .withTags(['wcag2a', 'wcag2aa'])
    .analyze()
  expect(accessibility.violations).toEqual([])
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

  const workflow = page.getByRole('navigation', { name: 'Innovation workflow' })
  await expect(workflow.getByRole('button')).toHaveCount(5)
  await workflow.getByRole('button', { name: /^Idea/ }).click()
  await expect(page.getByRole('heading', { name: 'Explore principles' })).toBeVisible()
  await workflow.getByRole('button', { name: /^Problem/ }).click()

  await expect(page.getByText('Click through')).toBeVisible()
  await expect(
    page.getByText('Find a suggested route and matching illustration quickly.'),
  ).toBeVisible()
  await page.getByRole('button', { name: /Improve Make useful performance better/ }).click()
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.getByText('What do you want to change?')).toBeVisible()
  await page.getByRole('button', { name: /Reduce cost/ }).click()
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.getByText('Suggested direction')).toBeVisible()
  await expect(page.getByText('A starting point, not evidence it will work.')).toBeVisible()
  await expect(page.locator('.innovation-express-result-hero')).toBeVisible()
  await expect(page.locator('.innovation-express-alternatives-grid button')).toHaveCount(4)
  await expect(page.getByText(/Selected from 4 ranked suggestions/)).toBeVisible()
  await page.locator('.innovation-express-alternatives-grid button').nth(1).click()
  await expect(page.locator('.innovation-express-alternatives-grid button').nth(1)).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.getByRole('button', { name: /Continue to test plan/ }).click()
  await expect(page.getByText('Plan an experiment')).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Idea to test' })).not.toBeEmpty()
  await expect(page.getByRole('textbox', { name: 'Test plan' })).not.toHaveValue(/proven/i)
  await page.getByRole('textbox', { name: 'Idea to test' }).fill('Reusable container')
  await page.getByRole('textbox', { name: 'Test plan' }).fill('Compare a pilot with the baseline')
  await page.getByRole('textbox', { name: 'Evidence or result' }).fill('Pilot reduced material use')
  await workflow.getByRole('button', { name: /^Result/ }).click()
  await expect(page.getByRole('textbox', { name: 'Evidence or result' })).toBeFocused()
  await workflow.getByRole('button', { name: /^Decision/ }).click()
  const summary = page.locator('.innovation-evidence-summary')
  await expect(summary).toContainText('Reduce cost')
  await expect(summary).toContainText('Reusable container')
  await expect(summary).toContainText('Compare a pilot with the baseline')
  await expect(summary).toContainText('Pilot reduced material use')
  await expect(summary).toContainText('Pending')
  await page.getByRole('button', { name: /Adapt Needs another iteration/ }).click()
  await expect(page.getByRole('button', { name: /Adapt Needs another iteration/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(summary).toContainText('Adapt')
  await page.getByRole('button', { name: /Close Innovation Studio/i }).click()
  await expect
    .poll(() =>
      page.evaluate(() => {
        const saved = localStorage.getItem('meanstat-innovation-workbench-v1')
        return saved ? JSON.parse(saved).decision : undefined
      }),
    )
    .toBe('adapt')
  await page.reload()
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Innovation Studio', { exact: true }).click()
  await page
    .locator('.innovation-phase-list')
    .getByRole('button', { name: /Decision/ })
    .click()
  await expect(summary).toContainText('Reusable container')
  await expect(summary).toContainText('Pilot reduced material use')
  await expect(page.getByRole('button', { name: /Adapt Needs another iteration/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})

test('preserves existing Innovation Studio plans without a recorded idea', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(async () => {
    const { defaultInnovationProject } = await import('/src/innovation/innovationWorkbench.ts')
    localStorage.setItem(
      'meanstat-innovation-workbench-v1',
      JSON.stringify({
        ...defaultInnovationProject(),
        problem: 'Existing problem',
        experiment: 'My existing plan',
        evidence: 'My existing evidence',
      }),
    )
  })
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Innovation Studio', { exact: true }).click()
  await page
    .locator('.innovation-phase-list')
    .getByRole('button', { name: /Decision/ })
    .click()
  const summary = page.locator('.innovation-evidence-summary')
  await expect(summary).toContainText('Existing problem')
  await expect(summary).toContainText('No idea recorded')
  await expect(summary).toContainText('My existing plan')
  await expect(summary).toContainText('My existing evidence')
})

test('attaches a Studio snapshot to an existing portfolio idea without replacing it', async ({
  page,
}) => {
  test.setTimeout(60_000)
  await createWorkbook(page)
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Innovation portfolio', { exact: true }).click()
  await page.getByRole('textbox', { name: 'Title' }).fill('Reusable packaging')
  await page.getByRole('textbox', { name: 'Description' }).fill('Original portfolio description')
  await page.getByRole('button', { name: /Add to portfolio/ }).click()
  await expect(page.locator('.innovation-portfolio-list')).toContainText('Reusable packaging')
  await expect
    .poll(() =>
      page.evaluate(() => {
        const saved = JSON.parse(localStorage.getItem('meanstat-innovation-portfolio-v1') ?? '{}')
        return saved.ideas?.[0]?.title
      }),
    )
    .toBe('Reusable packaging')
  const before = await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('meanstat-innovation-portfolio-v1') ?? '{}')
    return saved.ideas[0]
  })
  await page.getByRole('button', { name: /Close innovation portfolio/i }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Innovation Studio', { exact: true }).click()
  await page.getByRole('button', { name: /Detailed Write and refine/ }).click()
  await page.getByRole('textbox', { name: 'Situation in everyday language' }).fill('Too much waste')
  await page
    .locator('.innovation-phase-list')
    .getByRole('button', { name: /Experiment/ })
    .click()
  await page.getByRole('textbox', { name: 'Idea to test' }).fill('Reusable containers')
  await page.getByRole('textbox', { name: 'Test plan' }).fill('Compare a pilot with baseline')
  await page.getByRole('textbox', { name: 'Evidence or result' }).fill('Less material used')
  await page
    .locator('.innovation-phase-list')
    .getByRole('button', { name: /Decision/ })
    .click()
  await page.getByRole('button', { name: /Adapt Needs another iteration/ }).click()
  await page
    .getByRole('combobox', { name: 'Portfolio idea' })
    .selectOption({ label: 'Reusable packaging' })
  await page.getByRole('button', { name: 'Attach snapshot' }).click()
  await expect(page.getByRole('status')).toContainText('Snapshot attached')
  const after = await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('meanstat-innovation-portfolio-v1') ?? '{}')
    return saved.ideas[0]
  })
  const { studioSnapshot, ...unchanged } = after
  expect(unchanged).toEqual(before)
  expect(studioSnapshot).toMatchObject({
    problem: 'Too much waste',
    idea: 'Reusable containers',
    experiment: 'Compare a pilot with baseline',
    evidence: 'Less material used',
    decision: 'adapt',
  })
  await page
    .locator('.innovation-phase-list')
    .getByRole('button', { name: /Experiment/ })
    .click()
  await page.getByRole('textbox', { name: 'Evidence or result' }).fill('Later evidence')
  await page
    .locator('.innovation-phase-list')
    .getByRole('button', { name: /Decision/ })
    .click()
  await page.evaluate(() => {
    const original = Storage.prototype.setItem
    ;(window as unknown as { restorePortfolioWrite: () => void }).restorePortfolioWrite = () => {
      Storage.prototype.setItem = original
    }
    Storage.prototype.setItem = function (key, value) {
      if (key === 'meanstat-innovation-portfolio-v1')
        throw new DOMException('Storage full', 'QuotaExceededError')
      return original.call(this, key, value)
    }
  })
  await page.getByRole('button', { name: 'Attach snapshot' }).click()
  await expect(
    page.getByRole('region', { name: 'Portfolio snapshot' }).getByRole('alert'),
  ).toContainText('Could not attach the snapshot')
  expect(
    await page.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem('meanstat-innovation-portfolio-v1') ?? '{}')
      return saved.ideas[0].studioSnapshot.evidence
    }),
  ).toBe('Less material used')
  await page.evaluate(() =>
    (window as unknown as { restorePortfolioWrite: () => void }).restorePortfolioWrite(),
  )
  await page.getByRole('button', { name: 'Attach snapshot' }).click()
  await expect(page.getByRole('status')).toContainText('Snapshot attached')
  const intactPortfolio = await page.evaluate(() =>
    localStorage.getItem('meanstat-innovation-portfolio-v1'),
  )
  expect(intactPortfolio).not.toBeNull()
  await page.evaluate(() => localStorage.setItem('meanstat-innovation-portfolio-v1', '{broken'))
  await page.getByRole('button', { name: 'Attach snapshot' }).click()
  await expect(
    page.getByRole('region', { name: 'Portfolio snapshot' }).getByRole('alert'),
  ).toContainText('Could not attach the snapshot')
  expect(await page.evaluate(() => localStorage.getItem('meanstat-innovation-portfolio-v1'))).toBe(
    '{broken',
  )
  await page.evaluate(
    (value) => localStorage.setItem('meanstat-innovation-portfolio-v1', value),
    intactPortfolio!,
  )
  await page.getByRole('button', { name: 'Attach snapshot' }).click()
  await expect(page.getByRole('status')).toContainText('Snapshot attached')
  await page.getByRole('button', { name: /Close Innovation Studio/i }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Innovation portfolio', { exact: true }).click()
  const card = page
    .locator('.innovation-portfolio-list article')
    .filter({ hasText: 'Reusable packaging' })
  await card.getByText('Innovation Studio snapshot').click()
  await expect(card).toContainText('Original portfolio description')
  await expect(card).toContainText('Too much waste')
  await expect(card).toContainText('Later evidence')
  await expect(card).toContainText('adapt')
  await page.reload()
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Innovation portfolio', { exact: true }).click()
  await card.getByText('Innovation Studio snapshot').click()
  await expect(card).toContainText('Later evidence')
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

test('renames a Stickyboard and keeps its title locally', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Stickyboard', { exact: true }).click()

  await page.getByRole('button', { name: 'Rename board' }).click()
  const title = page.getByRole('textbox', { name: 'Board title' })
  await title.fill('  ')
  await expect(page.getByRole('button', { name: 'Save title' })).toBeDisabled()
  await title.fill('Workshop ideas')
  await title.press('Enter')
  await expect(page.getByRole('heading', { name: 'Workshop ideas' })).toBeVisible()

  await page.getByRole('button', { name: 'New board' }).click()
  await page.getByRole('navigation', { name: 'Stickyboards' }).getByText('Workshop ideas').click()
  await page.getByRole('button', { name: 'Rename board' }).click()
  await title.fill('Discarded title')
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByRole('heading', { name: 'Workshop ideas' })).toBeVisible()

  await page.reload()
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Stickyboard', { exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Workshop ideas' })).toBeVisible()
})

test('supports native English spelling corrections without changing worksheet formulas', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Browse datasets/ }).click()
  await page.getByRole('button', { name: 'Load dataset' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.locator('html')).toHaveAttribute('spellcheck', 'true')
  await expect(page.locator('html')).toHaveAttribute('autocorrect', 'on')
  await expect(page.getByRole('textbox', { name: 'Active cell formula' })).toHaveAttribute(
    'autocorrect',
    'off',
  )
  await expect(page.locator('.sheet-scroll')).toHaveAttribute('autocorrect', 'off')
  await expect(page.locator('.column-type').first()).toHaveText('numeric')

  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Stickyboard', { exact: true }).click()
  const text = page.getByRole('textbox', { name: 'Sticky text' })
  expect(await text.evaluate((element: HTMLTextAreaElement) => element.spellcheck)).toBe(true)
  await text.fill('A new ideaa')
  expect(
    await text.evaluate((element) =>
      element.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })),
    ),
  ).toBe(true)
  await text.fill('A new idea')
  await page.getByRole('button', { name: /Add sticky/ }).click()
  await expect(page.getByText('A new idea', { exact: true })).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: /^Continue / }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Stickyboard', { exact: true }).click()
  await expect(page.getByText('A new idea', { exact: true })).toBeVisible()
})

test('shows English worksheet labels and one-sample t-test results', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.setItem('meanstat-language', 'sv'))
  await page.reload()
  await expect.poll(() => page.evaluate(() => localStorage.getItem('meanstat-language'))).toBe('en')
  await page.getByRole('button', { name: /Browse datasets/ }).click()
  await page.getByRole('button', { name: 'Load dataset' }).click()
  await expect(page.locator('.column-type').first()).toHaveText('numeric')
  await expect(page.locator('.cell-input').first()).toHaveAttribute('aria-label', /, row 1$/)
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('One-sample t')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /One-sample t/ })
    .click()
  await page.getByRole('button', { name: 'Run test' }).click()
  const result = page.getByRole('region', { name: 'T-test result' })
  await expect(result.getByText('Degrees of freedom')).toBeVisible()
  await expect(result.getByText(/95% confidence interval:/)).toBeVisible()
  await expect(page.getByRole('heading', { name: /One-sample t-test/ })).toBeVisible()
})

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`brings new analysis results into view on mobile (${reducedMotion})`, async ({
    page,
  }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'Mobile results navigation.')
    await page.emulateMedia({ reducedMotion })
    await page.goto('/')
    await page.getByRole('button', { name: /Browse datasets/ }).click()
    await page.getByRole('button', { name: 'Load dataset' }).click()
    const toolbar = page.getByRole('region', { name: 'Toolbar' })
    expect(
      await toolbar.evaluate((element) => element.getBoundingClientRect().height),
    ).toBeLessThanOrEqual(56)
    expect(await toolbar.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(
      true,
    )
    await expect(page.getByLabel('Analysis column')).toBeInViewport()
    await expect(page.locator('.analysis-run-button')).toBeInViewport()
    await page.keyboard.press('Control+k')
    await page.locator('.command-palette-search input').fill('One-sample t')
    await page
      .locator('.command-palette-results')
      .getByRole('option', { name: /One-sample t/ })
      .click()
    await page.getByRole('button', { name: 'Run test' }).click()
    const session = page.locator('#session')
    await expect(page.getByRole('region', { name: 'T-test result' })).toBeVisible()
    await expect(session).toBeFocused()
    await expect
      .poll(() =>
        session.evaluate((element) => {
          const top = element.getBoundingClientRect().top
          return top >= -1 && top < window.innerHeight / 3
        }),
      )
      .toBe(true)
  })
}

test('shows scoped verification evidence in result and comparison views', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Browse datasets/ }).click()
  await page.getByRole('button', { name: 'Load dataset' }).click()
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('One-sample t')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /One-sample t/ })
    .click()
  await page.getByRole('button', { name: 'Run test' }).click()
  const session = page.locator('.session-panel')
  const evidence = session.locator('.result-verification').first()
  const summary = evidence.locator('summary')
  await expect(summary).toHaveText('Reference checks: selected cases only')
  await summary.focus()
  await page.keyboard.press('Enter')
  await expect(evidence).toContainText('SciPy 1.18.1')
  await expect(evidence).toContainText('do not verify this particular result or its assumptions')
  const accessibility = await new AxeBuilder({ page })
    .include('.result-verification')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(accessibility.violations).toEqual([])
  await evidence.getByRole('button', { name: 'Open analysis status' }).click()
  await expect(page.getByLabel('Verification registry')).toBeVisible()
  await page.getByRole('dialog').getByRole('button', { name: 'Close dialog' }).click()

  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('One-sample Z')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /One-sample Z/ })
    .click()
  await page.getByRole('button', { name: 'Run test' }).click()
  await expect(session.locator('.result-verification summary')).toHaveText('Unverified analysis')
  await session.locator('.result-verification summary').click()
  await expect(session.locator('.result-verification')).toContainText(
    'No verification details are linked to this result.',
  )

  await session.getByRole('checkbox', { name: 'Compare One-sample t-test' }).check()
  await session.getByRole('checkbox', { name: 'Compare One-sample Z-test' }).check()
  await session.getByRole('button', { name: 'Compare', exact: true }).click()
  const comparison = page.getByRole('region', { name: 'Analysis comparison' })
  await expect(comparison.getByText('Reference checks: selected cases only')).toBeVisible()
  await expect(comparison.getByText('Unverified analysis')).toBeVisible()

  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('Create graph')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Create graph/ })
    .click()
  await page.getByRole('combobox', { name: 'Graph type' }).selectOption('boxplot')
  await page.getByRole('button', { name: 'Create graph', exact: true }).click()
  await session.getByRole('button', { name: 'Cards' }).click()
  await expect(page.locator('.session-panel .general-graph').getByText('Boxplot')).toBeVisible()
  await session.getByRole('button', { name: 'Report', exact: true }).click()
  const report = page.getByRole('dialog', { name: 'Report builder' })
  await expect(report).toContainText('Reference checks: selected cases only')
  await expect(report).toContainText('No verification details are linked to this result.')
  await expect(report).toContainText('Worksheet: Worksheet 1')
  await expect(report).toContainText('Input fingerprint:')
  await expect(report.locator('.report-preview img')).toHaveCount(1)
  await expect(report.locator('.report-preview img').first()).toHaveAttribute('alt', /Boxplot/)
  const downloadPromise = page.waitForEvent('download')
  await report.getByRole('button', { name: 'HTML report' }).click()
  const stream = await (await downloadPromise).createReadStream()
  const chunks: Buffer[] = []
  for await (const chunk of stream) chunks.push(Buffer.from(chunk))
  const html = Buffer.concat(chunks).toString('utf8')
  expect(html).toContain('Reference checks: selected cases only')
  expect(html).toContain('No verification details are linked to this result.')
  expect(html).toContain('Rows included:')
  expect(html).toContain('Input fingerprint:')
  expect(html).toContain('<img src="data:image/png;base64,')

  const pdfDownload = page.waitForEvent('download')
  await report.getByRole('button', { name: 'PDF', exact: true }).click()
  const pdfStream = await (await pdfDownload).createReadStream()
  const pdfChunks: Buffer[] = []
  for await (const chunk of pdfStream) pdfChunks.push(Buffer.from(chunk))
  const pdf = Buffer.concat(pdfChunks)
  expect(pdf.toString('utf8', 0, 5)).toBe('%PDF-')
  expect(pdf.toString('latin1')).toContain('/Subtype /Image')

  const docxDownload = page.waitForEvent('download')
  await report.getByRole('button', { name: 'DOCX', exact: true }).click()
  const docxStream = await (await docxDownload).createReadStream()
  const docxChunks: Buffer[] = []
  for await (const chunk of docxStream) docxChunks.push(Buffer.from(chunk))
  const docx = Buffer.concat(docxChunks)
  expect(docx.toString('utf8', 0, 2)).toBe('PK')
  expect(docx.toString('latin1')).toContain('word/media/image1.png')

  await report.getByRole('button', { name: 'Use active result' }).click()
  await report.getByLabel('Report title').fill('Review report')
  await report
    .getByRole('checkbox', { name: 'Include charts from the recorded analysis results' })
    .uncheck()
  await expect(report.locator('.report-preview section')).toHaveCount(1)
  await expect
    .poll(() =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem('meanstat-report-settings') ?? '{}').title,
      ),
    )
    .toBe('Review report')
  await report.getByRole('button', { name: 'Close dialog' }).click()
  await page.reload()
  await page.getByRole('button', { name: /^Continue / }).click()
  await page.locator('.session-panel').getByRole('button', { name: 'Report', exact: true }).click()
  const restoredReport = page.getByRole('dialog', { name: 'Report builder' })
  await expect(restoredReport.getByLabel('Report title')).toHaveValue('Review report')
  await expect(
    restoredReport.getByRole('checkbox', {
      name: 'Include charts from the recorded analysis results',
    }),
  ).not.toBeChecked()
  await expect(restoredReport.locator('.report-preview section')).toHaveCount(1)
  await restoredReport.getByRole('button', { name: 'Close dialog' }).click()
  const activeRow = page.locator('.session-history-row').filter({
    has: page.locator('[aria-current="true"]'),
  })
  await activeRow.getByRole('button', { name: /Remove analysis:/ }).click()
  await page.locator('.session-panel').getByRole('button', { name: 'Report', exact: true }).click()
  await expect(restoredReport.getByRole('alert')).toContainText('no longer in the analysis history')
  await expect(restoredReport.getByRole('button', { name: 'HTML report' })).toBeDisabled()
  await restoredReport.getByRole('button', { name: 'Include all results' }).click()
  await expect(restoredReport.getByRole('button', { name: 'HTML report' })).toBeEnabled()
  await restoredReport.getByRole('button', { name: 'Close dialog' }).click()
  const historyCount = await page.locator('.session-history-row').count()
  page.once('dialog', (dialog) => void dialog.dismiss())
  await page.getByRole('button', { name: 'Clear all analyses' }).click()
  await expect(page.locator('.session-history-row')).toHaveCount(historyCount)
})

test('uses English fallback column names when importing a file with missing headers', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.locator('input[accept*=".csv"]').setInputFiles({
    name: 'missing-header.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('Name,\nPart,42\n'),
  })
  await expect(page.getByText('missing-header.csv: 1 rows imported.')).toBeVisible()
  await expect(page.locator('.sheet-scroll').getByText('Variable 2', { exact: true })).toBeVisible()
})

test('exports session results in English', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Browse datasets/ }).click()
  await page.getByRole('button', { name: 'Load dataset' }).click()
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('One-sample t')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /One-sample t/ })
    .click()
  await page.getByRole('button', { name: 'Run test' }).click()
  await expect(page.getByRole('region', { name: 'T-test result' })).toBeVisible()

  const downloadPromise = page.waitForEvent('download')
  await page.locator('.session-panel').getByRole('button', { name: 'Export', exact: true }).click()
  const stream = await (await downloadPromise).createReadStream()
  const chunks: Buffer[] = []
  for await (const chunk of stream) chunks.push(Buffer.from(chunk))
  const text = Buffer.concat(chunks).toString('utf8')
  expect(text).toContain('One-sample t-test')
  expect(text).toContain('Unverified analysis.')
  expect(text).toContain('Reference checks: selected cases only')
  expect(text).toContain('do not verify this particular result or its assumptions')
  expect(text).not.toContain('Ej verifierad analys.')
})

test('displays legacy analysis titles in English without rewriting the saved result', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Browse datasets/ }).click()
  await page.getByRole('button', { name: 'Load dataset' }).click()
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('One-sample t')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /One-sample t/ })
    .click()
  await page.getByRole('button', { name: 'Run test' }).click()
  await expect(page.getByRole('region', { name: 'T-test result' })).toBeVisible()
  await page.waitForFunction(() => localStorage.getItem('meanstat-analysis-history') !== null)
  await page.evaluate(() => {
    const key = 'meanstat-analysis-history'
    const history = JSON.parse(localStorage.getItem(key)!)
    history[0].result.title = '1-urvals t-test'
    localStorage.setItem(key, JSON.stringify(history))
  })

  await page.reload()
  await page.getByRole('button', { name: /^Continue / }).click()
  const history = page.getByRole('navigation', { name: 'Analysis history' })
  await expect(history.getByText('One-sample t-test')).toBeVisible()
  await expect(page.locator('.session-panel .result-verification summary')).toHaveText(
    'Reference checks: selected cases only',
  )
  await expect(history.getByText('1-urvals t-test')).toHaveCount(0)
  await expect
    .poll(() =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem('meanstat-analysis-history')!)[0].result.title,
      ),
    )
    .toBe('1-urvals t-test')
})

test('displays legacy chart labels in English without changing the saved chart', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Browse datasets/ }).click()
  await page.getByRole('button', { name: 'Load dataset' }).click()
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('Create graph')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Create graph/ })
    .click()
  await page.getByRole('combobox', { name: 'Graph type' }).selectOption('boxplot')
  await page.getByRole('button', { name: 'Create graph', exact: true }).click()
  await expect(page.locator('.session-panel .general-graph').getByText('Boxplot')).toBeVisible()
  await page.waitForFunction(() => localStorage.getItem('meanstat-analysis-history') !== null)
  await page.evaluate(() => {
    const key = 'meanstat-analysis-history'
    const history = JSON.parse(localStorage.getItem(key)!)
    const result = history[0].result
    result.title = 'Lådagram'
    result.graph.title = 'Lådagram'
    result.graph.xTitle = 'Grupp'
    result.graph.yTitle = 'Mätvärde'
    result.graph.data[0].name = 'Mätvärden'
    localStorage.setItem(key, JSON.stringify(history))
  })

  await page.reload()
  await page.getByRole('button', { name: /^Continue / }).click()
  const graph = page.locator('.session-panel .general-graph')
  await expect(graph.getByText('Boxplot')).toBeVisible()
  await expect(graph.locator('.graph-plot').getByText('Measurement', { exact: true })).toBeVisible()
  await expect
    .poll(() =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem('meanstat-analysis-history')!)[0].result.graph.title,
      ),
    )
    .toBe('Lådagram')
})

test('displays saved legacy acceptance chart labels in English without rewriting the chart', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Browse datasets/ }).click()
  await page.getByRole('button', { name: 'Load dataset' }).click()
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('Create graph')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Create graph/ })
    .click()
  await page.getByRole('button', { name: 'Create graph', exact: true }).click()
  await expect(page.locator('.session-panel .general-graph')).toBeVisible()
  await page.waitForFunction(() => localStorage.getItem('meanstat-analysis-history') !== null)
  await page.evaluate(() => {
    const key = 'meanstat-analysis-history'
    const history = JSON.parse(localStorage.getItem(key)!)
    const result = history[0].result
    result.title = 'OC-kurva'
    result.graph = {
      kind: 'ocCurve',
      title: 'OC-kurva',
      xTitle: 'Andel defekta (%)',
      yTitle: 'Sannolikhet att acceptera',
      sampleLabel: 'Stickprovsstorlek n = 50, acceptanstal c = 2',
      sampleCount: 2,
      cumulativeAxis: false,
      data: [
        {
          type: 'scatter',
          mode: 'lines',
          name: 'Sannolikhet att acceptera',
          x: [1, 5],
          y: [0.9, 0.1],
        },
      ],
    }
    localStorage.setItem(key, JSON.stringify(history))
  })
  await page.reload()
  await page.getByRole('button', { name: /^Continue / }).click()
  const graph = page.locator('.session-panel .general-graph')
  await expect(graph.getByRole('heading', { name: 'OC curve', exact: true })).toBeVisible()
  await expect(graph.getByText('Sample size n = 50, acceptance number c = 2')).toBeVisible()
  await expect(graph.locator('.graph-plot').getByText('Percent defective (%)')).toBeVisible()
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem('meanstat-analysis-history')!)[0].result.graph.title,
    ),
  ).toBe('OC-kurva')
})

test('shows advanced control chart results in English', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Browse datasets/ }).click()
  await page.getByRole('button', { name: 'Load dataset' }).click()
  const cells = page.locator('.cell-input')
  for (let index = 0; index < 10; index += 1) {
    await cells.nth(index).fill(String(index + 1))
    await cells.nth(index).blur()
  }

  for (const [kind, expected] of [
    ['cusum', 'Standardized two-sided CUSUM'],
    ['ewma', 'Limits vary over time'],
    ['c', 'C chart'],
  ]) {
    await page.keyboard.press('Control+k')
    await page.locator('.command-palette-search input').fill('CUSUM')
    await page.locator('.command-palette-results').getByRole('option', { name: /CUSUM/ }).click()
    await page.getByRole('combobox', { name: 'Chart type' }).selectOption(kind)
    await page.getByRole('button', { name: 'Run control chart' }).click()
    await expect(
      page.locator('.session-panel').getByText(expected, { exact: false }).first(),
    ).toBeVisible()
  }
})

test('keeps clipboard operations in the column-name editor out of the worksheet', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Browse datasets/ }).click()
  await page.getByRole('button', { name: 'Load dataset' }).click()
  const firstCell = page.locator('.cell-input').first()
  const original = await firstCell.inputValue()
  await page.locator('.column-label').first().click()
  await page
    .getByRole('button', { name: /Rename column/ })
    .first()
    .click()
  const editor = page.getByRole('textbox', { name: 'New column name' })
  await expect(editor).toBeVisible()
  const events = await editor.evaluate((input) => {
    const data = new DataTransfer()
    data.setData('text/plain', 'changed\tvalues')
    return ['copy', 'cut', 'paste'].map((type) =>
      input.dispatchEvent(
        new ClipboardEvent(type, { bubbles: true, cancelable: true, clipboardData: data }),
      ),
    )
  })
  expect(events).toEqual([true, true, true])
  await expect(firstCell).toHaveValue(original)
})

test('reports statistical validation errors in English', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Browse datasets/ }).click()
  await page.getByRole('button', { name: 'Load dataset' }).click()
  const cells = page.locator('.cell-input')
  await expect(cells).toHaveCount(10)
  for (let index = 0; index < 10; index += 1) {
    await cells.nth(index).fill('5')
    await cells.nth(index).blur()
  }
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('One-sample t')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /One-sample t/ })
    .click()
  await page.getByRole('button', { name: 'Run test' }).click()
  await expect(page.getByText('A one-sample t-test requires varying values.')).toBeVisible()
})

test('puts quick sticky creation ahead of other controls on mobile and desktop', async ({
  page,
}) => {
  await createWorkbook(page)
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Stickyboard', { exact: true }).click()
  const aside = page.locator('.stickyboard-layout aside')
  const button = page.getByRole('button', { name: 'Add sticky' })
  const asideBounds = await aside.boundingBox()
  const buttonBounds = await button.boundingBox()
  expect(asideBounds).not.toBeNull()
  expect(buttonBounds).not.toBeNull()
  expect(buttonBounds!.y + buttonBounds!.height).toBeLessThanOrEqual(
    asideBounds!.y + asideBounds!.height,
  )
  expect(await aside.evaluate((element) => element.scrollTop)).toBe(0)
  await page.getByRole('textbox', { name: 'Sticky text' }).fill('Quick idea')
  await button.click()
  await expect(page.getByText('Quick idea', { exact: true })).toBeVisible()
  await page.getByText('Category and color', { exact: true }).focus()
  await page.keyboard.press('Enter')
  await page.getByRole('textbox', { name: 'Category' }).fill('Ideas')
  await page.getByRole('combobox', { name: 'Color', exact: true }).selectOption('blue')
  await page.getByRole('textbox', { name: 'Sticky text' }).fill('Categorized idea')
  await button.click()
  await expect(page.getByText('Categorized idea', { exact: true })).toBeVisible()
  await expect
    .poll(() =>
      page.evaluate(() => {
        const boards = JSON.parse(localStorage.getItem('meanstat-stickyboards-v1') ?? '[]')
        return boards[0]?.notes.find((note: { text: string }) => note.text === 'Categorized idea')
      }),
    )
    .toMatchObject({ category: 'Ideas', color: 'blue' })
})

test('creates and votes on a local Stickyboard idea', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Stickyboard', { exact: true }).click()
  await page.getByRole('textbox', { name: 'Sticky text' }).fill('Reduce setup waste')
  await page.getByText('Category and color', { exact: true }).click()
  await page.getByRole('textbox', { name: 'Category' }).fill('Quick wins')
  await page.getByRole('button', { name: /Add sticky/ }).click()
  await expect(page.getByText('Reduce setup waste', { exact: true })).toBeVisible()
  await page.locator('.sticky-note footer button').first().click()
  await expect(page.locator('.sticky-note footer button').first()).toHaveText('Vote · 1')
  const sticky = page.locator('.sticky-note').first()
  const before = await sticky.boundingBox()
  await sticky.hover()
  await page.mouse.move(before!.x + 80, before!.y + 40)
  await page.mouse.down()
  await page.mouse.move(before!.x + 180, before!.y + 120)
  await page.mouse.up()
  const after = await sticky.boundingBox()
  expect(after!.x).toBeGreaterThan(before!.x)
  const resize = page.locator('.sticky-note-resize').first()
  const resizeBefore = await resize.boundingBox()
  const sizeBefore = await sticky.boundingBox()
  await resize.hover()
  await page.mouse.down()
  await page.mouse.move(resizeBefore!.x + 70, resizeBefore!.y + 50)
  await page.mouse.up()
  const sizeAfter = await sticky.boundingBox()
  expect(sizeAfter!.width).toBeGreaterThan(sizeBefore!.width)
  expect(sizeAfter!.height).toBeGreaterThan(sizeBefore!.height)
  const widthAfter = await sticky.evaluate((element) => element.style.width)
  const heightAfter = await sticky.evaluate((element) => element.style.height)
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(sticky).toHaveCSS('width', '220px')
  await page.getByRole('button', { name: 'Redo', exact: true }).click()
  await expect(sticky).toHaveCSS('width', widthAfter)
  await page.reload()
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Stickyboard', { exact: true }).click()
  await expect(sticky).toHaveCSS('width', widthAfter)
  await expect(sticky).toHaveCSS('height', heightAfter)
})

test('migrates, edits, searches and undoes Stickyboard changes locally', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => {
    localStorage.setItem(
      'meanstat-stickyboards-v1',
      JSON.stringify([
        {
          id: 'legacy-board',
          title: 'Legacy',
          updatedAt: '2026-01-01',
          notes: [
            { id: 'legacy-note', text: 'Old idea', category: 'Ideas', color: 'yellow', votes: 2 },
          ],
        },
      ]),
    )
  })
  await page.reload()
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Stickyboard', { exact: true }).click()
  const sticky = page.locator('.sticky-note')
  await expect(sticky).toBeVisible()
  await expect(sticky).toHaveCSS('width', '220px')
  await page.getByRole('checkbox', { name: 'Select Old idea' }).check()
  await page.getByRole('button', { name: 'Edit selected' }).click()
  await page.getByRole('textbox', { name: 'Edit sticky text' }).fill('Updated idea')
  await page.getByRole('button', { name: 'Save sticky' }).click()
  await expect(sticky.getByText('Updated idea')).toBeVisible()
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(sticky.getByText('Old idea')).toBeVisible()
  await page.getByRole('button', { name: 'Redo', exact: true }).click()
  await expect(sticky.getByText('Updated idea')).toBeVisible()
  await page.getByRole('textbox', { name: 'Search notes' }).fill('not found')
  await expect(sticky).toHaveCount(0)
  await page.getByRole('textbox', { name: 'Search notes' }).clear()
  await page.reload()
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Stickyboard', { exact: true }).click()
  await expect(page.locator('.sticky-note').getByText('Updated idea')).toBeVisible()
  await expect(page.locator('.sticky-note footer button').first()).toHaveText('Vote · 2')
})

test('moves selected Stickyboard notes together and restores their geometry and layers', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Stickyboard', { exact: true }).click()
  for (const text of ['First note', 'Second note', 'Third note']) {
    await page.getByRole('textbox', { name: 'Sticky text' }).fill(text)
    await page.getByRole('button', { name: /Add sticky/ }).click()
  }
  const first = page.locator('.sticky-note').filter({ hasText: 'First note' })
  const second = page.locator('.sticky-note').filter({ hasText: 'Second note' })
  const third = page.locator('.sticky-note').filter({ hasText: 'Third note' })
  await page.getByRole('checkbox', { name: 'Select First note' }).check()
  await page.getByRole('checkbox', { name: 'Select Second note' }).check()
  const beforeFirst = Number.parseFloat(await first.evaluate((element) => element.style.left))
  const beforeSecond = Number.parseFloat(await second.evaluate((element) => element.style.left))
  const beforeZ = Number.parseFloat(await first.evaluate((element) => element.style.zIndex))
  const thirdZ = Number.parseFloat(await third.evaluate((element) => element.style.zIndex))
  await first.scrollIntoViewIfNeeded()
  const position = await first.boundingBox()
  await page.mouse.move(position!.x + 80, position!.y + 40)
  await page.mouse.down()
  await page.mouse.move(position!.x + 130, position!.y + 60)
  await page.mouse.up()
  await expect(first).toHaveCSS('left', `${beforeFirst + 50}px`)
  await expect(second).toHaveCSS('left', `${beforeSecond + 50}px`)
  expect(
    Number.parseFloat(await first.evaluate((element) => element.style.zIndex)),
  ).toBeGreaterThan(thirdZ)
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(first).toHaveCSS('left', `${beforeFirst}px`)
  await expect(first).toHaveCSS('z-index', `${beforeZ}`)
  await expect(second).toHaveCSS('left', `${beforeSecond}px`)
  await page.getByRole('button', { name: 'Redo', exact: true }).click()
  await expect(first).toHaveCSS('left', `${beforeFirst + 50}px`)
  await expect(second).toHaveCSS('left', `${beforeSecond + 50}px`)
  await page.getByRole('checkbox', { name: 'Select First note' }).check()
  await page.getByRole('checkbox', { name: 'Select Second note' }).check()
  await page.getByRole('button', { name: 'Move right' }).click()
  await expect(first).toHaveCSS('left', `${beforeFirst + 60}px`)
  await expect(second).toHaveCSS('left', `${beforeSecond + 60}px`)
  await page.getByRole('button', { name: 'Send to back' }).click()
  expect(Number.parseFloat(await second.evaluate((element) => element.style.zIndex))).toBeLessThan(
    Number.parseFloat(await third.evaluate((element) => element.style.zIndex)),
  )
  await page.getByRole('button', { name: 'Bring to front' }).click()
  expect(
    Number.parseFloat(await first.evaluate((element) => element.style.zIndex)),
  ).toBeGreaterThan(Number.parseFloat(await third.evaluate((element) => element.style.zIndex)))
  await page.getByRole('button', { name: 'Delete selected' }).click()
  await expect(page.locator('.sticky-note')).toHaveCount(1)
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(page.locator('.sticky-note')).toHaveCount(3)
  const savedZ = await first.evaluate((element) => element.style.zIndex)
  await page.reload()
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Stickyboard', { exact: true }).click()
  await expect(first).toHaveCSS('left', `${beforeFirst + 60}px`)
  await expect(first).toHaveCSS('z-index', savedZ)
  await expect(second).toHaveCSS('left', `${beforeSecond + 60}px`)
})

test('adds, arranges and restores free-standing Stickyboard text', async ({ page }, testInfo) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Stickyboard', { exact: true }).click()

  await page.getByRole('textbox', { name: 'Sticky text' }).fill('Idea underneath')
  await page.getByRole('button', { name: /Add sticky/ }).click()
  await page.getByRole('textbox', { name: 'Heading or text' }).fill('Workshop heading')
  await page.getByRole('button', { name: /Add text/ }).click()
  const heading = page.locator('.stickyboard-text').filter({ hasText: 'Workshop heading' })
  const sticky = page.locator('.sticky-note').filter({ hasText: 'Idea underneath' })
  await expect(heading).toHaveCSS('font-size', '30px')
  await page.getByRole('button', { name: 'Send to back' }).click()
  expect(Number(await heading.evaluate((element) => element.style.zIndex))).toBeLessThan(
    Number(await sticky.evaluate((element) => element.style.zIndex)),
  )
  await page.getByRole('button', { name: 'Bring to front' }).click()
  await page.getByRole('button', { name: 'Move right' }).click()
  await expect(heading).toHaveCSS('left', '34px')
  await page.getByRole('spinbutton', { name: 'Text box width' }).fill('420')
  await page.getByRole('spinbutton', { name: 'Text box height' }).fill('120')
  await expect(heading).toHaveCSS('width', '420px')
  await expect(heading).toHaveCSS('height', '120px')
  await page.getByRole('button', { name: 'Edit selected' }).click()
  await page.getByRole('textbox', { name: 'Edit board text' }).fill('Updated heading')
  await page.getByLabel('Edit font size').selectOption('36')
  await page.getByRole('button', { name: 'Save text' }).click()
  await expect(heading).toHaveCount(0)
  const updated = page.locator('.stickyboard-text').filter({ hasText: 'Updated heading' })
  await expect(updated).toHaveCSS('font-size', '36px')
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(heading).toBeVisible()
  await page.getByRole('button', { name: 'Redo', exact: true }).click()
  await expect(updated).toBeVisible()

  if (testInfo.project.name === 'desktop') {
    await updated.scrollIntoViewIfNeeded()
    const position = await updated.boundingBox()
    if (!position) throw new Error('Text box is not visible.')
    await page.mouse.move(position.x + 80, position.y + 35)
    await page.mouse.down()
    await page.mouse.move(position.x + 130, position.y + 55)
    await page.mouse.up()
    await expect(updated).toHaveCSS('left', '84px')
    await expect(updated).toHaveCSS('top', '44px')
    const handle = page.getByRole('button', { name: 'Resize Updated heading' })
    const handlePosition = await handle.boundingBox()
    if (!handlePosition) throw new Error('Text resize handle is not visible.')
    await page.mouse.move(handlePosition.x + 5, handlePosition.y + 5)
    await page.mouse.down()
    await page.mouse.move(handlePosition.x + 45, handlePosition.y + 25)
    await page.mouse.up()
    await expect(updated).toHaveCSS('width', '460px')
  }
  const headingCheckbox = page.getByRole('checkbox', { name: 'Select Updated heading' })
  if (!(await headingCheckbox.isChecked())) {
    await headingCheckbox.focus()
    await page.keyboard.press('Space')
  }
  const widthBeforeKeyResize = Number.parseFloat(
    await updated.evaluate((element) => element.style.width),
  )
  await page.getByRole('button', { name: 'Resize Updated heading' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(updated).toHaveCSS('width', `${widthBeforeKeyResize + 10}px`)
  const noteCheckbox = page.getByRole('checkbox', { name: 'Select Idea underneath' })
  await noteCheckbox.focus()
  await page.keyboard.press('Space')
  const beforeGroupMove = Number.parseFloat(await updated.evaluate((element) => element.style.left))
  await page.getByRole('button', { name: 'Move right' }).click()
  await expect(updated).toHaveCSS('left', `${beforeGroupMove + 10}px`)
  await expect(sticky).toHaveCSS('left', '34px')
  const expectedLeft = await updated.evaluate((element) => element.style.left)
  const expectedWidth = await updated.evaluate((element) => element.style.width)
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const boards = JSON.parse(localStorage.getItem('meanstat-stickyboards-v1') ?? '[]')
        return boards[0]?.texts?.[0]?.text
      }),
    )
    .toBe('Updated heading')
  await page.reload()
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Stickyboard', { exact: true }).click()
  await expect(updated).toHaveCSS('left', expectedLeft)
  await expect(updated).toHaveCSS('width', expectedWidth)
  await expect(updated).toHaveCSS('font-size', '36px')
  await page.getByRole('textbox', { name: 'Heading or text' }).fill('Description')
  await page.getByRole('combobox', { name: 'Text style', exact: true }).selectOption('text')
  await page.getByRole('button', { name: /Add text/ }).click()
  await expect(page.locator('.stickyboard-text-text').getByText('Description')).toBeVisible()
  await page.getByRole('button', { name: 'Delete selected' }).click()
  await expect(page.locator('.stickyboard-text-text')).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(page.locator('.stickyboard-text-text')).toHaveCount(1)
})

test('creates a new Stickyboard from a template without changing the existing board', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Stickyboard', { exact: true }).click()
  await page.getByRole('textbox', { name: 'Sticky text' }).fill('Original note')
  await page.getByRole('button', { name: /Add sticky/ }).click()
  await page.getByRole('combobox', { name: 'New board template' }).selectOption('swot')
  await page.getByRole('button', { name: 'New board' }).click()
  await expect(page.locator('.sticky-note')).toHaveCount(4)
  await expect(page.locator('.sticky-note').filter({ hasText: 'Strengths' })).toHaveCount(1)
  await page
    .getByRole('navigation', { name: 'Stickyboards' })
    .getByText('Untitled stickyboard')
    .click()
  await expect(page.locator('.sticky-note').getByText('Original note')).toBeVisible()
})

test('transfers Stickyboard ideas without replacing portfolio ideas', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Innovation portfolio', { exact: true }).click()
  await page.getByRole('textbox', { name: 'Title' }).fill('Existing portfolio idea')
  await page.getByRole('button', { name: /Add to portfolio/ }).click()
  await expect(
    page.locator('.innovation-portfolio-list').getByText('Existing portfolio idea'),
  ).toBeVisible()
  await page.getByRole('button', { name: /Close innovation portfolio/i }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Stickyboard', { exact: true }).click()
  await page.getByRole('textbox', { name: 'Sticky text' }).fill('Transferred idea')
  await page.getByRole('button', { name: /Add sticky/ }).click()
  await page.getByRole('button', { name: 'Promote', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Idea saved')
  await page.getByRole('button', { name: 'Close Stickyboard' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Innovation portfolio', { exact: true }).click()
  await expect(
    page.locator('.innovation-portfolio-list').getByText('Existing portfolio idea'),
  ).toBeVisible()
  await expect(
    page.locator('.innovation-portfolio-list').getByText('Transferred idea'),
  ).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Innovation portfolio', { exact: true }).click()
  await expect(
    page.locator('.innovation-portfolio-list').getByText('Existing portfolio idea'),
  ).toBeVisible()
  await expect(
    page.locator('.innovation-portfolio-list').getByText('Transferred idea'),
  ).toBeVisible()
})

test('reports invalid local Stickyboard data without overwriting it', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.setItem('meanstat-stickyboards-v1', '{broken'))
  await page.reload()
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Stickyboard', { exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('original data was not overwritten')
  await expect(page.getByRole('button', { name: 'New board' })).toBeDisabled()
  expect(await page.evaluate(() => localStorage.getItem('meanstat-stickyboards-v1'))).toBe(
    '{broken',
  )
})

test('reports a failed Stickyboard transfer without replacing invalid portfolio data', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Stickyboard', { exact: true }).click()
  await page.getByRole('textbox', { name: 'Sticky text' }).fill('Transfer safely')
  await page.getByRole('button', { name: /Add sticky/ }).click()
  await page.evaluate(() => localStorage.setItem('meanstat-innovation-portfolio-v1', '{broken'))
  await page.getByRole('button', { name: 'Promote', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Could not transfer')
  expect(await page.evaluate(() => localStorage.getItem('meanstat-innovation-portfolio-v1'))).toBe(
    '{broken',
  )
  await page.evaluate(() => localStorage.setItem('meanstat-innovation-portfolio-v1', '{}'))
  await page.getByRole('button', { name: 'Promote', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Idea saved')
  await expect(page.getByRole('alert')).toHaveCount(0)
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

  await expect(
    page.locator('.innovation-portfolio-list').getByText('Reduce packaging waste', { exact: true }),
  ).toBeVisible()
  await expect(page.getByText('1 ideas')).toBeVisible()
  await page.getByRole('textbox', { name: 'Signal or technology' }).fill('Solid-state battery')
  await page.getByRole('textbox', { name: 'Source' }).fill('Industry report')
  await page.getByRole('button', { name: /Add signal/ }).click()
  await expect(page.getByText('1 signals')).toBeVisible()
  await expect(page.getByText('Solid-state battery')).toBeVisible()
  await page.getByRole('button', { name: 'Advance' }).click()
  await expect(page.getByRole('article').getByText('Select', { exact: true }).first()).toBeVisible()
  await page.getByRole('button', { name: 'Campaigns', exact: true }).click()
  await page.getByRole('textbox', { name: 'Campaign title' }).fill('Packaging challenge')
  await page
    .getByRole('textbox', { name: 'Concrete challenge' })
    .fill('Reduce disposable packaging by twenty percent')
  await page.getByRole('button', { name: /Launch campaign/ }).click()
  await expect(page.getByText('Packaging challenge', { exact: true }).last()).toBeVisible()
  await page.getByRole('button', { name: 'Workflows', exact: true }).click()
  await expect(page.getByText('SMART PIPELINE ROUTING', { exact: true })).toBeVisible()
  await expect(page.getByText('Fund top priorities', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Submissions', exact: true }).click()
  await page.getByRole('combobox', { name: 'Campaign' }).selectOption({ index: 1 })
  await page.getByRole('textbox', { name: 'Submission title' }).fill('Supplier refill proposal')
  await page
    .getByRole('textbox', { name: 'Proposal' })
    .fill('Introduce reusable packaging in the local supply chain.')
  await page.getByRole('button', { name: /Add submission/ }).click()
  await expect(page.getByText('Supplier refill proposal', { exact: true }).last()).toBeVisible()
  await page.getByRole('button', { name: 'Discussion', exact: true }).click()
  await page.getByRole('combobox', { name: 'Initiative' }).selectOption({ index: 1 })
  await page.getByRole('textbox', { name: 'Author' }).fill('Reviewer')
  await page
    .getByRole('textbox', { name: 'Comment' })
    .fill('A supplier pilot should validate damage and return rates.')
  await page.getByRole('button', { name: /Add comment/ }).click()
  await expect(
    page.getByText('A supplier pilot should validate damage and return rates.'),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Activity', exact: true }).click()
  await expect(page.getByText('AUDIT TRAIL', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Financial', exact: true }).click()
  await expect(page.getByText('NPV, ROI and payback', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Strategy', exact: true }).click()
  await page.getByRole('textbox', { name: 'Goal title' }).fill('Reduce packaging waste')
  await page.getByRole('spinbutton', { name: 'Goal target' }).fill('100')
  await page.getByRole('spinbutton', { name: 'Goal current' }).fill('25')
  await page.getByRole('button', { name: /Add goal/ }).click()
  await expect(
    page.locator('.innovation-strategy-grid').getByText('Reduce packaging waste', { exact: true }),
  ).toBeVisible()
  await page.getByRole('textbox', { name: 'Milestone title' }).fill('Pilot approved')
  await page.getByLabel('Milestone date').fill('2027-03-31')
  await page.getByRole('button', { name: /Add milestone/ }).click()
  await expect(
    page.locator('.innovation-strategy-grid').getByText('Pilot approved', { exact: true }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Team', exact: true }).click()
  await page.getByRole('textbox', { name: 'Name' }).fill('Local reviewer')
  await page.getByRole('button', { name: /Add participant/ }).click()
  await expect(page.getByText('Local reviewer', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Whiteboard intake', exact: true }).click()
  await page.getByRole('textbox', { name: 'Idea title' }).fill('Reusable tray')
  await page.getByRole('textbox', { name: 'Details' }).fill('Replace single-use packaging.')
  await page.getByRole('button', { name: /Capture idea/ }).click()
  await expect(page.getByText('Reusable tray', { exact: true }).last()).toBeVisible()
  await page.getByRole('button', { name: 'Leaderboard', exact: true }).click()
  await expect(page.getByText('ENGAGEMENT', { exact: true })).toBeVisible()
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

test('previews contingency tables and shows scoped reference evidence', async ({ page }) => {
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
  const dialog = page.getByRole('dialog', { name: 'Contingency table and chi-square test' })
  await expect(dialog.getByText('Live preview')).toBeVisible()
  await expect(dialog.getByText(/complete observations/)).toBeVisible()
  await dialog.getByRole('button', { name: 'Run test' }).click()

  const independenceResult = page.getByRole('region', {
    name: 'Contingency table and chi-square',
  })
  await expect(independenceResult).toBeVisible()
  await expect(page.locator('.session-panel .result-verification summary').first()).toHaveText(
    'Reference checks: selected cases only',
  )

  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('Contingency table')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Contingency table/i })
    .click()
  const contingencyDialog = page.getByRole('dialog', {
    name: 'Contingency table and chi-square test',
  })
  await contingencyDialog.getByLabel('Mode').selectOption('contingency')
  await contingencyDialog.getByRole('button', { name: 'Run test' }).click()

  const result = page.getByRole('region', { name: 'Contingency table result' })
  await expect(result).toBeVisible()
  const evidence = page.locator('.session-panel .result-verification').first()
  await expect(evidence.locator('summary')).toHaveText('Reference checks: selected cases only')
  await evidence.locator('summary').click()
  await expect(evidence).toContainText('SciPy 1.18.1')
  await expect(evidence).toContainText('do not verify this particular result or its assumptions')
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

test('preserves a small t-test p-value through the worker and local history', async ({ page }) => {
  await createWorkbook(page)
  const rows = Array.from({ length: 31 }, (_, index) => String(index + 35))
  await page.locator('input[accept*=".csv"]').setInputFiles({
    name: 'tail-fixture.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(['Tail fixture', ...rows].join('\n')),
  })
  await expect(page.getByText('tail-fixture.csv: 31 rows imported.')).toBeVisible()
  await expect(page.getByText(/No delimiter was detected; imported as one column/)).toBeVisible()
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('One-sample t')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /One-sample t/ })
    .click()
  await page.getByRole('button', { name: 'Run test' }).click()
  await expect(page.getByRole('region', { name: 'T-test result' })).toContainText('< 0.001')
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const history = JSON.parse(localStorage.getItem('meanstat-analysis-history') ?? '[]')
        return history[0]?.result?.oneSampleT?.pValue
      }),
    )
    .toBeGreaterThan(0)
  const pValue = await page.evaluate(() => {
    const history = JSON.parse(localStorage.getItem('meanstat-analysis-history') ?? '[]')
    return history[0].result.oneSampleT.pValue
  })
  expect(Math.abs(pValue / 3.453200197733726e-24 - 1)).toBeLessThan(1e-9)
})

test('rejects malformed single-column CSV without replacing the workbook', async ({ page }) => {
  await createWorkbook(page)
  await page.locator('input[accept*=".csv"]').setInputFiles({
    name: 'valid.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('Value\n10\n20'),
  })
  await expect(page.getByText('valid.csv: 2 rows imported.')).toBeVisible()
  await page.locator('input[accept*=".csv"]').setInputFiles({
    name: 'malformed.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('Value\n"unclosed'),
  })
  await expect(page.getByText('Quoted field unterminated')).toBeVisible()
  await expect(page.locator('.sheet-scroll').getByText('Value', { exact: true })).toBeVisible()
  await expect(page.locator('.cell-input').first()).toHaveValue('10')
})

test('runs a low-degrees-of-freedom ANOVA through the worker', async ({ page }) => {
  await createWorkbook(page)
  await page.locator('input[accept*=".csv"]').setInputFiles({
    name: 'anova.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('Measurement,Group\n1,A\n3,A\n2,B\n5,B\n6,C\n9,C'),
  })
  await expect(page.getByText('anova.csv: 6 rows imported.')).toBeVisible()
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('One-way ANOVA')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /One-way ANOVA/ })
    .click()
  await page.getByLabel('Measurement column').selectOption({ label: 'C1 · Measurement' })
  await page.getByLabel('Grouping column').selectOption({ label: 'C2 · Group' })
  await page.getByRole('button', { name: 'Run ANOVA' }).click()
  await expect(page.getByRole('region', { name: 'One-way ANOVA result' })).toBeVisible()
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const history = JSON.parse(localStorage.getItem('meanstat-analysis-history') ?? '[]')
        return history[0]?.result?.oneWayAnova?.pairwise?.[0]?.confidenceInterval?.[0]
      }),
    )
    .toBeCloseTo(-9.501634131890967, 4)
})

test('preserves a small multi-group Tukey tail through the worker and history', async ({
  page,
}) => {
  await createWorkbook(page)
  const rows = [0, 50, 100].flatMap((offset, group) =>
    Array.from(
      { length: 20 },
      (_, index) => `${index + offset},${String.fromCharCode(65 + group)}`,
    ),
  )
  await page.locator('input[accept*=".csv"]').setInputFiles({
    name: 'anova-tail.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(['Measurement,Group', ...rows].join('\n')),
  })
  await expect(page.getByText('anova-tail.csv: 60 rows imported.')).toBeVisible()
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('One-way ANOVA')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /One-way ANOVA/ })
    .click()
  await page.getByLabel('Measurement column').selectOption({ label: 'C1 · Measurement' })
  await page.getByLabel('Grouping column').selectOption({ label: 'C2 · Group' })
  await page.getByRole('button', { name: 'Run ANOVA' }).click()
  const result = page.getByRole('region', { name: 'One-way ANOVA result' })
  await expect(result.getByRole('row', { name: /A − C/ })).toContainText('< 0.001')
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const history = JSON.parse(localStorage.getItem('meanstat-analysis-history') ?? '[]')
        const p = history[0]?.result?.oneWayAnova?.pairwise?.[1]?.adjustedPValue
        return typeof p === 'number' ? Math.abs(p / 6.415235266203324e-50 - 1) : 1
      }),
    )
    .toBeLessThan(1e-3)
})

test('explains the scope of reference fixtures in analysis status', async ({ page }) => {
  await createWorkbook(page)
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('Analysis status')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Analysis status/ })
    .click()
  const registry = page.getByLabel('Verification registry')
  const paired = registry.locator('.verification-registry-row').filter({ hasText: 'Paired t-test' })
  await expect(paired).toContainText('Reference fixture passed')
  await expect(paired).toContainText('missing pair')
  await expect(paired).toContainText('Tolerance:')
  const anova = registry.locator('.verification-registry-row').filter({
    has: page.getByText('One-way ANOVA', { exact: true }),
  })
  await expect(anova).toContainText('Reference fixture passed')
  await expect(anova).toContainText('Other inputs and assumptions remain unverified')
})

test('passes automated WCAG A and AA checks', async ({ page }, testInfo) => {
  if (!testInfo.project.name.includes('desktop')) test.skip()
  await page.addInitScript(() => localStorage.setItem('meanstat-theme', 'light'))
  await page.goto('/')
  const privacyLink = page.getByRole('link', { name: 'Data privacy' })
  await expect(privacyLink).toHaveCSS('text-decoration-line', 'underline')
  await expect(privacyLink).toHaveCSS('font-weight', '600')
  expect(await privacyLink.evaluate((element) => getComputedStyle(element).color)).not.toBe(
    await privacyLink.evaluate((element) => getComputedStyle(element.parentElement!).color),
  )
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

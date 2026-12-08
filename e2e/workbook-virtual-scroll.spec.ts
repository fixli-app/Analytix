import { expect, test } from '@playwright/test'

test('renders and edits the final virtualized row in a 500k-row workbook', async ({
  page,
}, testInfo) => {
  test.skip(
    !testInfo.project.name.includes('desktop'),
    'Large rendering benchmark runs in desktop Chromium only.',
  )
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.evaluate(async () => {
    const { useWorkbookStore } = await import('/src/store/workbook.ts')
    const columns = [{ id: 'C1', name: 'Index', type: 'numeric' as const }]
    const rows = Array.from({ length: 500_000 }, (_, index) => ({ C1: String(index) }))
    useWorkbookStore.getState().replaceData(columns, rows)
  })

  const scrollContainer = page.locator('.sheet-scroll')
  await expect(page.locator('[data-row="0"][data-column="C1"]')).toBeVisible()
  const initialVirtualRows = await page.locator('.cell-input[data-column="C1"]').count()
  const scrollStarted = Date.now()
  await scrollContainer.evaluate((element) => {
    element.scrollTop = element.scrollHeight
  })
  const lastCell = page.locator('[data-row="499999"][data-column="C1"]')
  await expect(lastCell).toBeVisible({ timeout: 15_000 })
  const scrollElapsedMs = Date.now() - scrollStarted

  const editStarted = Date.now()
  await lastCell.fill('500000')
  await lastCell.press('Enter')
  await expect(lastCell).toHaveValue('500000')
  const editElapsedMs = Date.now() - editStarted

  const finalVirtualRows = await page.locator('.cell-input[data-column="C1"]').count()
  expect(initialVirtualRows).toBeLessThan(100)
  expect(finalVirtualRows).toBeLessThan(100)
  console.log(
    JSON.stringify({ initialVirtualRows, finalVirtualRows, scrollElapsedMs, editElapsedMs }),
  )
})

test('pastes a large TSV block through the worksheet event path', async ({ page }, testInfo) => {
  test.skip(
    !testInfo.project.name.includes('desktop'),
    'Clipboard paste benchmark runs in desktop Chromium only.',
  )
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'New column' }).click()
  const rowCount = 20_000
  const tsv = Array.from({ length: rowCount }, (_, index) => String(index + 1)).join('\n')
  const started = Date.now()
  await page.locator('.sheet-scroll').evaluate((element, payload) => {
    const clipboardData = new DataTransfer()
    clipboardData.setData('text/plain', payload)
    element.dispatchEvent(
      new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData }),
    )
  }, tsv)
  await expect
    .poll(async () =>
      page.evaluate(async () => {
        const { useWorkbookStore } = await import('/src/store/workbook.ts')
        return useWorkbookStore.getState().rows.length
      }),
    )
    .toBe(rowCount)
  await page.locator('.sheet-scroll').evaluate((element) => {
    element.scrollTop = element.scrollHeight
  })
  const lastCell = page.locator(`[data-row="${rowCount - 1}"][data-column="C1"]`)
  await expect(lastCell).toHaveValue(String(rowCount), { timeout: 15_000 })
  const elapsedMs = Date.now() - started
  const renderedCells = await page.locator('.cell-input[data-column="C1"]').count()
  expect(renderedCells).toBeLessThan(100)
  console.log(JSON.stringify({ pastedRows: rowCount, elapsedMs, renderedCells }))
})

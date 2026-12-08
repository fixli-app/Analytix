import { expect, test } from '@playwright/test'

test('measures 50k and 500k workbook state replacement in Chromium', async ({ page }) => {
  await page.goto('/')
  const result = await page.evaluate(async () => {
    const workbook = await import('/src/store/workbook.ts')
    const store = workbook.useWorkbookStore

    const benchmark = (rowCount: number) => {
      const columns = [{ id: 'C1', name: 'Index', type: 'numeric' as const }]
      const rows = Array.from({ length: rowCount }, (_, index) => ({ C1: String(index) }))
      const started = performance.now()
      store.getState().replaceData(columns, rows)
      const elapsed = performance.now() - started
      const state = store.getState()
      return {
        rowCount,
        elapsedMs: elapsed,
        actualRows: state.rows.length,
        first: state.rows[0]?.C1,
        last: state.rows[state.rows.length - 1]?.C1,
      }
    }

    const fiftyK = benchmark(50_000)
    const fiveHundredK = benchmark(500_000)
    return { fiftyK, fiveHundredK }
  })

  expect(result.fiftyK.actualRows).toBe(50_000)
  expect(result.fiftyK.first).toBe('0')
  expect(result.fiftyK.last).toBe('49999')
  expect(result.fiveHundredK.actualRows).toBe(500_000)
  expect(result.fiveHundredK.first).toBe('0')
  expect(result.fiveHundredK.last).toBe('499999')
  console.log(JSON.stringify(result))
})

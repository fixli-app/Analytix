import { expect, test } from '@playwright/test'

test('measures 500k workbook first/last edit and virtual state', async ({ page }) => {
  await page.goto('/')
  const result = await page.evaluate(async () => {
    const workbook = await import('/src/store/workbook.ts')
    const projects = await import('/src/utils/projects.ts')
    const store = workbook.useWorkbookStore
    const columns = [{ id: 'C1', name: 'Index', type: 'numeric' as const }]
    const rows = Array.from({ length: 500_000 }, (_, index) => ({ C1: String(index) }))
    store.getState().replaceData(columns, rows)

    const editStart = performance.now()
    store.getState().setActiveCell(499_999, 0)
    store.getState().setCell(499_999, 'C1', '500000')
    const editElapsed = performance.now() - editStart

    store.getState().setActiveCell(250_000, 0)
    const document = workbook.workbookDocument(store.getState())
    const saveStart = performance.now()
    await projects.saveAutosave(document)
    const saveElapsed = performance.now() - saveStart
    const loadStart = performance.now()
    const loaded = await projects.loadAutosave()
    const loadElapsed = performance.now() - loadStart

    return {
      rowCount: store.getState().rows.length,
      editElapsedMs: editElapsed,
      lastValue: store.getState().rows[499_999]?.C1,
      undoAvailable: store.getState().past.length > 0,
      saveElapsedMs: saveElapsed,
      loadElapsedMs: loadElapsed,
      loadedRows: loaded && 'sheets' in loaded ? loaded.sheets[0]?.rows.length : undefined,
    }
  })

  expect(result.rowCount).toBe(500_000)
  expect(result.lastValue).toBe('500000')
  expect(result.undoAvailable).toBe(true)
  console.log(JSON.stringify(result))
})

test('pastes 20k rows into a 100k-row sheet without dropping columns', async ({ page }) => {
  await page.goto('/')
  const result = await page.evaluate(async () => {
    const { useWorkbookStore } = await import('/src/store/workbook.ts')
    const store = useWorkbookStore
    store.getState().replaceData(
      [{ id: 'C1', name: 'Index', type: 'numeric' }],
      Array.from({ length: 100_000 }, (_, index) => ({ C1: String(index) })),
    )
    const data = Array.from({ length: 20_000 }, (_, index) => [String(index), `item ${index}`])
    const start = performance.now()
    store.getState().pasteCells(80_000, 0, data)
    const elapsedMs = performance.now() - start
    return {
      elapsedMs,
      rowCount: store.getState().rows.length,
      last: store.getState().rows[99_999],
      columns: store.getState().columns.length,
    }
  })
  expect(result.rowCount).toBe(100_000)
  expect(result.columns).toBe(2)
  expect(result.last).toEqual({ C1: '19999', C2: 'item 19999' })
  expect(result.elapsedMs).toBeLessThan(10_000)
  console.log(JSON.stringify(result))
})

test('handles a large TSV paste through the worksheet', async ({ page }) => {
  test.setTimeout(40_000)
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.evaluate(async () => {
    const { useWorkbookStore } = await import('/src/store/workbook.ts')
    useWorkbookStore.getState().replaceData(
      [{ id: 'C1', name: 'Index', type: 'numeric' }],
      Array.from({ length: 100_000 }, (_, index) => ({ C1: String(index) })),
    )
  })
  const grid = page.getByRole('region', { name: 'Worksheet clipboard area' })
  await grid.focus()
  const elapsedMs = await grid.evaluate((element) => {
    const data = Array.from({ length: 20_000 }, (_, index) => `${index}\titem ${index}`).join('\n')
    const clipboardData = new DataTransfer()
    clipboardData.setData('text/plain', data)
    const start = performance.now()
    element.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, clipboardData }))
    return performance.now() - start
  })
  const last = await page.evaluate(async () => {
    const { useWorkbookStore } = await import('/src/store/workbook.ts')
    return useWorkbookStore.getState().rows[19_999]
  })
  expect(last).toEqual({ C1: '19999', C2: 'item 19999' })
  expect(elapsedMs).toBeLessThan(10_000)
  console.log(JSON.stringify({ worksheetPasteElapsedMs: elapsedMs }))
})

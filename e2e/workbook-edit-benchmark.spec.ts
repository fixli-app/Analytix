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

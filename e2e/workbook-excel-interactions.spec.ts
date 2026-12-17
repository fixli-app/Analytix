import { expect, test } from '@playwright/test'

test('dragging the fill handle repeats the selected cell pattern', async ({ page }, testInfo) => {
  test.skip(
    !testInfo.project.name.includes('desktop'),
    'Pointer drag test runs in desktop Chromium only.',
  )
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.evaluate(async () => {
    const { useWorkbookStore } = await import('/src/store/workbook.ts')
    useWorkbookStore.getState().replaceData(
      [
        { id: 'C1', name: 'A', type: 'numeric' },
        { id: 'C2', name: 'B', type: 'numeric' },
      ],
      [
        { C1: '10', C2: '20' },
        { C1: '30', C2: '40' },
        { C1: '', C2: '' },
        { C1: '', C2: '' },
      ],
    )
  })
  await expect(page.locator('[data-row="0"][data-column="C1"]')).toBeVisible()
  await page.locator('[data-row="0"][data-column="C1"]').click()
  await page.locator('[data-row="1"][data-column="C2"]').click({ modifiers: ['Shift'] })
  const handle = page.getByRole('button', { name: 'Fill selection' })
  const target = page.locator('[data-row="3"][data-column="C2"]')
  const handleBox = await handle.boundingBox()
  const targetBox = await target.boundingBox()
  if (!handleBox || !targetBox) throw new Error('Fill handle or target cell is not visible.')
  await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2)
  await page.mouse.down()
  await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2, {
    steps: 8,
  })
  await page.mouse.up()
  await expect
    .poll(async () =>
      page.evaluate(async () => {
        const { useWorkbookStore } = await import('/src/store/workbook.ts')
        return useWorkbookStore.getState().rows.map((row) => [row.C1, row.C2])
      }),
    )
    .toEqual([
      ['10', '20'],
      ['30', '40'],
      ['10', '20'],
      ['30', '40'],
    ])
})

test('cut clears a selected worksheet range as one edit', async ({ page }, testInfo) => {
  test.skip(
    !testInfo.project.name.includes('desktop'),
    'Keyboard clipboard test runs in desktop Chromium only.',
  )
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.evaluate(async () => {
    const { useWorkbookStore } = await import('/src/store/workbook.ts')
    useWorkbookStore.getState().replaceData(
      [
        { id: 'C1', name: 'A', type: 'numeric' },
        { id: 'C2', name: 'B', type: 'numeric' },
      ],
      [
        { C1: '1', C2: '2' },
        { C1: '3', C2: '4' },
      ],
    )
  })
  const first = page.locator('[data-row="0"][data-column="C1"]')
  const last = page.locator('[data-row="1"][data-column="C2"]')
  await first.click()
  await last.click({ modifiers: ['Shift'] })
  await last.press('Control+x')
  await expect
    .poll(async () =>
      page.evaluate(async () => {
        const { useWorkbookStore } = await import('/src/store/workbook.ts')
        return useWorkbookStore.getState().rows.map((row) => [row.C1, row.C2])
      }),
    )
    .toEqual([
      ['', ''],
      ['', ''],
    ])
})

test('copies and pastes a selected rectangle with keyboard shortcuts', async ({
  page,
}, testInfo) => {
  test.skip(
    !testInfo.project.name.includes('desktop'),
    'Clipboard shortcut test runs in desktop Chromium only.',
  )
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.evaluate(async () => {
    const { useWorkbookStore } = await import('/src/store/workbook.ts')
    useWorkbookStore.getState().replaceData(
      [
        { id: 'C1', name: 'A', type: 'numeric' },
        { id: 'C2', name: 'B', type: 'numeric' },
      ],
      [
        { C1: '1', C2: '2' },
        { C1: '3', C2: '4' },
        { C1: '', C2: '' },
        { C1: '', C2: '' },
      ],
    )
  })

  await page.locator('[data-row="0"][data-column="C1"]').click()
  const sourceEnd = page.locator('[data-row="1"][data-column="C2"]')
  await sourceEnd.click({ modifiers: ['Shift'] })
  await sourceEnd.press('Control+c')
  const destination = page.locator('[data-row="2"][data-column="C1"]')
  await destination.click()
  await destination.press('Control+v')
  await expect
    .poll(async () =>
      page.evaluate(async () => {
        const { useWorkbookStore } = await import('/src/store/workbook.ts')
        return useWorkbookStore
          .getState()
          .rows.slice(2, 4)
          .map((row) => [row.C1, row.C2])
      }),
    )
    .toEqual([
      ['1', '2'],
      ['3', '4'],
    ])
})

test('pastes quoted data into an empty sheet and undoes the entire expansion', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  const grid = page.getByRole('region', { name: 'Worksheet clipboard area' })
  await grid.focus()
  await grid.evaluate((element) => {
    const clipboardData = new DataTransfer()
    clipboardData.setData('text/plain', '"one\tcell"\t12\r\n"line 1\nline 2"\t13')
    element.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, clipboardData }))
  })
  await expect(page.getByText('2 new columns added; check inferred types.')).toBeVisible()
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const { useWorkbookStore } = await import('/src/store/workbook.ts')
        return useWorkbookStore.getState().rows
      }),
    )
    .toEqual([
      { C1: 'one\tcell', C2: '12' },
      { C1: 'line 1\nline 2', C2: '13' },
    ])
  await page.getByRole('combobox', { name: 'Data type for Variable 2' }).selectOption('text')
  await expect(page.getByText('Variable 2: data type changed to text.')).toBeVisible()
  await page.keyboard.press('Control+z')
  await page.keyboard.press('Control+z')
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const { useWorkbookStore } = await import('/src/store/workbook.ts')
        return useWorkbookStore.getState().columns.length
      }),
    )
    .toBe(0)
  await grid.focus()
  await grid.evaluate((element) => {
    const clipboardData = new DataTransfer()
    clipboardData.setData('text/plain', '"quoted"')
    element.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, clipboardData }))
  })
  await expect(page.locator('[data-row="0"][data-column="C1"]')).toHaveValue('"quoted"')
})

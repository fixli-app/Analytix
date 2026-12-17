import { expect, test, type Page } from '@playwright/test'

async function setWorkbook(page: Page, value: string) {
  await page.evaluate(async (cell) => {
    const { useWorkbookStore } = await import('/src/store/workbook.ts')
    useWorkbookStore
      .getState()
      .replaceData([{ id: 'C1', name: 'Value', type: 'text' }], [{ C1: cell }])
  }, value)
  await expect(page.locator('.statusbar')).toContainText('Workbook saved locally')
}

async function savedCell(page: Page) {
  return page.evaluate(async () => {
    const request = indexedDB.open('meanstat-projects', 1)
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    try {
      const read = db.transaction('workbooks').objectStore('workbooks').get('autosave')
      return await new Promise<string | undefined>((resolve, reject) => {
        read.onsuccess = () => resolve(read.result?.sheets?.[0]?.rows?.[0]?.C1)
        read.onerror = () => reject(read.error)
      })
    } finally {
      db.close()
    }
  })
}

async function downloadBackup(page: Page): Promise<Buffer> {
  await page.getByRole('link', { name: 'MeanStat home' }).click()
  await page.getByRole('button', { name: 'Local backup' }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download complete backup (.json)' }).click(),
  ])
  const stream = await download.createReadStream()
  const chunks: Buffer[] = []
  for await (const chunk of stream) chunks.push(Buffer.from(chunk))
  return Buffer.concat(chunks)
}

async function selectBackup(page: Page, content: Buffer) {
  await page.getByLabel('Choose complete backup file').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: content,
  })
}

test('explains workbook save status and complete backup scope before export', async ({
  page,
}, testInfo) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Local backup' }).click()
  const panel = page.locator('.local-backup-panel')
  await expect(panel.getByRole('heading', { name: /Workbook saved locally/ })).toBeVisible()
  await expect(panel.getByRole('heading', { name: 'Project file (.meanstat)' })).toBeVisible()
  await expect(panel).toContainText('Contains the workbook only.')
  await expect(panel.getByRole('heading', { name: 'Complete local backup (.json)' })).toBeVisible()
  await expect(panel.getByRole('note')).toContainText('not encrypted or password-protected')
  await expect(panel.getByRole('note')).toContainText('Anyone with access to the file can read it.')
  await expect(panel).toContainText('Browser storage can be cleared or evicted')
  await expect(
    panel.getByRole('button', { name: 'Download complete backup (.json)' }),
  ).toBeVisible()
  await expect(panel.getByLabel('Choose complete backup file')).toBeVisible()
  await expect(panel.getByRole('button', { name: 'Restore complete local backup' })).toBeVisible()
  if (testInfo.project.name.includes('mobile')) {
    const cards = await panel.locator('.local-backup-type').evaluateAll((elements) =>
      elements.map((element) => {
        const { top, bottom } = element.getBoundingClientRect()
        return { top, bottom }
      }),
    )
    expect(cards).toHaveLength(2)
    expect(cards[1].top).toBeGreaterThanOrEqual(cards[0].bottom)
    expect(await panel.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
  }
})

test('backs up and restores workbook and creative data without affecting other site data', async ({
  page,
}) => {
  await page.goto('/')
  await page.evaluate(async () => {
    const { defaultInnovationProject } = await import('/src/innovation/innovationWorkbench.ts')
    localStorage.setItem(
      'meanstat-innovation-workbench-v1',
      JSON.stringify({
        ...defaultInnovationProject(),
        title: 'Studio project retained',
      }),
    )
    localStorage.setItem(
      'meanstat-flowcharts-v2',
      JSON.stringify({
        version: 2,
        activeBoardId: 'diagram-1',
        boards: [{ id: 'diagram-1', title: 'Local diagram', nodes: [], edges: [] }],
      }),
    )
    localStorage.setItem(
      'meanstat-quality-workspace',
      JSON.stringify({
        dmaicPhaseNotes: { Define: 'Local quality note' },
      }),
    )
  })
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await setWorkbook(page, 'Before backup')
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Stickyboard', { exact: true }).click()
  await page.getByRole('textbox', { name: 'Sticky text' }).fill('Preserved idea')
  await page.getByRole('button', { name: /Add sticky/ }).click()
  await page.getByRole('button', { name: 'Promote', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Idea saved')
  await page.getByRole('button', { name: 'Close Stickyboard' }).click()
  await page.evaluate(() => localStorage.setItem('unrelated-site-data', 'untouched'))
  const backup = await downloadBackup(page)
  await page.getByRole('button', { name: 'Close local backup' }).click()
  await page.getByRole('button', { name: /Continue/ }).click()
  await setWorkbook(page, 'After backup')
  await page.getByRole('link', { name: 'MeanStat home' }).click()
  await page.evaluate(() => {
    const boards = JSON.parse(localStorage.getItem('meanstat-stickyboards-v1')!)
    boards[0].notes[0].text = 'Changed idea'
    localStorage.setItem('meanstat-stickyboards-v1', JSON.stringify(boards))
  })
  await page.getByRole('button', { name: 'Local backup' }).click()
  await selectBackup(page, backup)
  await expect(page.getByText(/1 worksheets/)).toBeVisible()
  page.once('dialog', (dialog) => void dialog.dismiss())
  await page.getByRole('button', { name: 'Restore complete local backup' }).click()
  expect(
    await page.evaluate(async () => {
      const { useWorkbookStore } = await import('/src/store/workbook.ts')
      return useWorkbookStore.getState().rows[0].C1
    }),
  ).toBe('After backup')
  page.once('dialog', (dialog) => void dialog.accept())
  await Promise.all([
    page.waitForEvent('load'),
    page.getByRole('button', { name: 'Restore complete local backup' }).click(),
  ])
  await expect(page.getByRole('button', { name: 'Local backup' })).toBeVisible()
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const { useWorkbookStore } = await import('/src/store/workbook.ts')
        return useWorkbookStore.getState().rows[0]?.C1
      }),
    )
    .toBe('Before backup')
  const restored = await page.evaluate(() => ({
    sticky: localStorage.getItem('meanstat-stickyboards-v1'),
    portfolio: localStorage.getItem('meanstat-innovation-portfolio-v1'),
    workbench: localStorage.getItem('meanstat-innovation-workbench-v1'),
    flowcharts: localStorage.getItem('meanstat-flowcharts-v2'),
    quality: localStorage.getItem('meanstat-quality-workspace'),
    unrelated: localStorage.getItem('unrelated-site-data'),
  }))
  expect(restored.sticky).toContain('Preserved idea')
  expect(restored.sticky).not.toContain('Changed idea')
  expect(restored.portfolio).toContain('Preserved idea')
  expect(restored.workbench).toContain('Studio project retained')
  expect(restored.flowcharts).toContain('Local diagram')
  expect(restored.quality).toContain('Local quality note')
  expect(restored.unrelated).toBe('untouched')
  await page.getByRole('button', { name: /Continue/ }).click()
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('meanstat-innovation-workbench-v1')))
    .toContain('Studio project retained')
})

test('preserves previous data when a restore fails and the user cancels recovery', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await setWorkbook(page, 'Backup version')
  const backup = await downloadBackup(page)
  await page.getByRole('button', { name: 'Close local backup' }).click()
  await page.getByRole('button', { name: /Continue/ }).click()
  await setWorkbook(page, 'Current version')
  await page.getByRole('link', { name: 'MeanStat home' }).click()
  await page.evaluate(() => localStorage.setItem('meanstat-recovery-test', 'keep current'))
  await page.getByRole('button', { name: 'Local backup' }).click()
  await selectBackup(page, backup)
  await page.addInitScript(() => {
    if (sessionStorage.getItem('fail-restore-once') !== 'yes') return
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (
        this === localStorage &&
        key.startsWith('meanstat-') &&
        sessionStorage.getItem('fail-restore-once') === 'yes'
      ) {
        sessionStorage.removeItem('fail-restore-once')
        throw new DOMException('Storage full', 'QuotaExceededError')
      }
      return original.call(this, key, value)
    }
  })
  await page.evaluate(() => sessionStorage.setItem('fail-restore-once', 'yes'))
  page.once('dialog', (dialog) => void dialog.accept())
  await Promise.all([
    page.waitForEvent('load'),
    page.getByRole('button', { name: 'Restore complete local backup' }).click(),
  ])
  await expect(page.getByRole('heading', { name: 'Local data recovery' })).toBeVisible()
  await page.getByRole('button', { name: 'Cancel restore and recover previous data' }).click()
  await expect(page.getByRole('button', { name: 'Local backup' })).toBeVisible()
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const { useWorkbookStore } = await import('/src/store/workbook.ts')
        return useWorkbookStore.getState().rows[0]?.C1
      }),
    )
    .toBe('Current version')
  expect(await page.evaluate(() => localStorage.getItem('meanstat-recovery-test'))).toBe(
    'keep current',
  )
})

test('does not replace a current workbook with an older legacy autosave', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await setWorkbook(page, 'Initial')
  await page.evaluate(async () => {
    function open(name: string): Promise<IDBDatabase> {
      return new Promise((resolve, reject) => {
        const request = indexedDB.open(name, 1)
        request.onupgradeneeded = () => {
          if (!request.result.objectStoreNames.contains('workbooks'))
            request.result.createObjectStore('workbooks')
        }
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
    }
    async function put(name: string, value: string) {
      const db = await open(name)
      const tx = db.transaction('workbooks', 'readwrite')
      tx.objectStore('workbooks').put(
        {
          version: 1,
          activeSheetId: 's1',
          sheets: [
            {
              id: 's1',
              name: 'Sheet',
              columns: [{ id: 'C1', name: 'Value', type: 'text' }],
              rows: [{ C1: value }],
            },
          ],
        },
        'autosave',
      )
      await new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
      db.close()
    }
    await put('meanstat-projects', 'Current workbook')
    await put('statlab-projects', 'Old legacy workbook')
  })
  const second = await context.newPage()
  await second.goto('/')
  await expect(second.getByRole('button', { name: 'Local backup' })).toBeVisible()
  await expect
    .poll(() =>
      second.evaluate(async () => {
        const { useWorkbookStore } = await import('/src/store/workbook.ts')
        return useWorkbookStore.getState().rows[0]?.C1
      }),
    )
    .toBe('Current workbook')
  await second.close()
})

test('reports malformed autosave without overwriting it', async ({ page, context }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await setWorkbook(page, 'Initial')
  await page.evaluate(async () => {
    const request = indexedDB.open('meanstat-projects', 1)
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    const tx = db.transaction('workbooks', 'readwrite')
    tx.objectStore('workbooks').put({ damaged: 'preserve me' }, 'autosave')
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    db.close()
  })
  const second = await context.newPage()
  await second.goto('/')
  await expect(second.getByRole('alert')).toContainText('Local workbook could not be restored')
  await second.getByRole('button', { name: 'Local backup' }).click()
  await expect(
    second.getByRole('button', { name: 'Download complete backup (.json)' }),
  ).toBeDisabled()
  await expect(second.locator('.local-backup-panel').getByRole('alert')).toContainText(
    'Backup export is disabled to avoid creating an incomplete file',
  )
  await second.waitForTimeout(1200)
  expect(
    await second.evaluate(async () => {
      const request = indexedDB.open('meanstat-projects', 1)
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
      const get = db.transaction('workbooks', 'readonly').objectStore('workbooks').get('autosave')
      return await new Promise((resolve, reject) => {
        get.onsuccess = () => {
          db.close()
          resolve(get.result)
        }
        get.onerror = () => reject(get.error)
      })
    }),
  ).toEqual({ damaged: 'preserve me' })
  await second.close()
})

test('reports local storage quota errors and clears the warning after a successful save', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Stickyboard', { exact: true }).click()
  await page.evaluate(() => {
    const original = Storage.prototype.setItem
    ;(window as unknown as { restoreSetItem: () => void }).restoreSetItem = () => {
      Storage.prototype.setItem = original
    }
    Storage.prototype.setItem = function (key, value) {
      if (key === 'meanstat-stickyboards-v1')
        throw new DOMException('Storage full', 'QuotaExceededError')
      return original.call(this, key, value)
    }
  })
  await page.getByRole('textbox', { name: 'Sticky text' }).fill('Unsaved idea')
  await page.getByRole('button', { name: /Add sticky/ }).click()
  await expect(page.getByRole('alert')).toContainText('Could not save Stickyboard')
  await page.getByRole('button', { name: 'Close Stickyboard' }).click()
  const storageWarning = page.getByRole('button', {
    name: 'Some local data could not be saved. Open Settings for details.',
  })
  await expect(storageWarning).toBeVisible()
  await storageWarning.click()
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText(
    'Could not save Stickyboard',
  )
  await page.getByRole('button', { name: 'Download complete backup (.json)' }).click()
  await expect(page.getByRole('dialog')).toContainText('Resolve the local storage errors')
  await page.evaluate(() => (window as unknown as { restoreSetItem: () => void }).restoreSetItem())
  await page.getByRole('button', { name: 'Close dialog' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Stickyboard', { exact: true }).click()
  await page.getByRole('button', { name: 'Retry saving' }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.getByRole('button', { name: 'Close Stickyboard' }).click()
  await expect(page.locator('.statusbar')).not.toContainText('Some local data could not be saved')
})

test('rejects invalid backup files before any local data is replaced', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Local backup' }).click()
  await selectBackup(page, Buffer.from('{"format":"meanstat-local-backup","version":2}'))
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('Unsupported backup')
  await expect(page.getByRole('button', { name: 'Restore complete local backup' })).toBeDisabled()
})

test('reports workbook autosave quota failures and recovers after retry', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await setWorkbook(page, 'Saved before failure')
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put
    ;(window as unknown as { restorePut: () => void }).restorePut = () => {
      IDBObjectStore.prototype.put = original
    }
    IDBObjectStore.prototype.put = function (value, key) {
      if (key === 'autosave') throw new DOMException('Storage full', 'QuotaExceededError')
      return original.call(this, value, key)
    }
  })
  await page.evaluate(async () => {
    const { useWorkbookStore } = await import('/src/store/workbook.ts')
    useWorkbookStore.getState().setCell(0, 'C1', 'Not yet saved')
  })
  await expect(page.locator('.statusbar')).toContainText('Autosave could not be written')
  await page.evaluate(() => (window as unknown as { restorePut: () => void }).restorePut())
  await page.evaluate(async () => {
    const { useWorkbookStore } = await import('/src/store/workbook.ts')
    useWorkbookStore.getState().setCell(0, 'C1', 'Saved after retry')
  })
  await expect(page.locator('.statusbar')).toContainText('Workbook saved locally')
})

test('prevents an older tab from overwriting a newer workbook', async ({ page, context }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await expect(
    page.getByRole('button', { name: 'Export workbook project (.meanstat, workbook only)' }),
  ).toBeVisible()
  await expect(page.locator('.statusbar')).toContainText('Workbook saved locally')
  await page.locator('input[accept*=".csv"]').setInputFiles({
    name: 'concurrency.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('Value\nShared starting point'),
  })
  await expect(page.getByText('concurrency.csv: 1 rows imported.')).toBeVisible()
  await expect.poll(() => savedCell(page)).toBe('Shared starting point')
  const second = await context.newPage()
  await second.goto('/')
  await second.getByRole('button', { name: /^Continue / }).click()
  await expect(second.locator('.cell-input').first()).toHaveValue('Shared starting point')
  await expect(second.locator('.statusbar')).toContainText('Workbook saved locally')

  await page.locator('.cell-input').first().fill('Saved in first tab')
  await page.locator('.cell-input').first().press('Enter')
  await expect(page.locator('.statusbar')).toContainText('Workbook saved locally')
  await expect.poll(() => savedCell(second)).toBe('Saved in first tab')

  await second.locator('.cell-input').first().fill('Unsaved in second tab')
  await expect(second.locator('.statusbar')).toContainText('Editing, not yet saved')
  await second.locator('.cell-input').first().press('Enter')
  await expect(second.locator('.statusbar')).toContainText('changed in another tab')
  await expect(second.getByLabel('Workspace status')).toContainText('Not saved')
  await expect(second.getByRole('alert')).toContainText('changed in another tab')
  expect(await savedCell(page)).toBe('Saved in first tab')
  await expect(second.locator('.cell-input').first()).toHaveValue('Unsaved in second tab')
  const [exported] = await Promise.all([
    second.waitForEvent('download'),
    second.getByRole('button', { name: 'Export workbook', exact: true }).click(),
  ])
  const stream = await exported.createReadStream()
  const chunks: Buffer[] = []
  for await (const chunk of stream) chunks.push(Buffer.from(chunk))
  const project = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  expect(project.sheets[0].rows[0].C1).toBe('Unsaved in second tab')
  await second.close()
  expect(await savedCell(page)).toBe('Saved in first tab')
})

test('rejects a stale tab after a backup is restored', async ({ page, context }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.locator('input[accept*=".csv"]').setInputFiles({
    name: 'restore-concurrency.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('Value\nBackup value'),
  })
  await expect.poll(() => savedCell(page)).toBe('Backup value')
  const backup = await downloadBackup(page)
  await page.getByRole('button', { name: 'Close local backup' }).click()
  const second = await context.newPage()
  await second.goto('/')
  await second.getByRole('button', { name: /^Continue / }).click()
  await expect(second.locator('.cell-input').first()).toHaveValue('Backup value')

  await page.getByRole('button', { name: 'Local backup' }).click()
  await selectBackup(page, backup)
  page.once('dialog', (dialog) => void dialog.accept())
  await Promise.all([
    page.waitForEvent('framenavigated', { predicate: (frame) => frame === page.mainFrame() }),
    page.getByRole('button', { name: 'Restore complete local backup' }).click(),
  ])
  await expect(page.getByRole('button', { name: 'Local backup' })).toBeVisible({ timeout: 60_000 })
  await second.locator('.cell-input').first().fill('Stale edit after restore')
  await second.locator('.cell-input').first().press('Enter')
  await expect(second.getByRole('alert')).toContainText('changed in another tab')
  expect(await savedCell(page)).toBe('Backup value')
  await second.close()
})

test('allows only one of two simultaneous conflicting saves', async ({ page, context }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.locator('input[accept*=".csv"]').setInputFiles({
    name: 'race.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('Value\nInitial'),
  })
  await expect.poll(() => savedCell(page)).toBe('Initial')
  const second = await context.newPage()
  await second.goto('/')
  await second.getByRole('button', { name: /^Continue / }).click()
  await expect(second.locator('.cell-input').first()).toHaveValue('Initial')

  await Promise.all([
    page.locator('.cell-input').first().fill('First edit'),
    second.locator('.cell-input').first().fill('Second edit'),
  ])
  await Promise.all([
    page.locator('.cell-input').first().press('Enter'),
    second.locator('.cell-input').first().press('Enter'),
  ])
  await expect
    .poll(
      async () =>
        (await page.getByRole('alert').count()) + (await second.getByRole('alert').count()),
    )
    .toBe(1)
  const firstFailed = (await page.getByRole('alert').count()) === 1
  await expect((firstFailed ? page : second).getByRole('alert')).toContainText(
    'changed in another tab',
  )
  expect(await savedCell(page)).toBe(firstFailed ? 'Second edit' : 'First edit')
  await second.close()
})

test('does not partially save a workbook if its revision cannot be written', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.locator('input[accept*=".csv"]').setInputFiles({
    name: 'atomic-save.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('Value\nPreviously saved'),
  })
  await expect.poll(() => savedCell(page)).toBe('Previously saved')
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put
    ;(window as unknown as { restoreRevisionPut: () => void }).restoreRevisionPut = () => {
      IDBObjectStore.prototype.put = original
    }
    IDBObjectStore.prototype.put = function (value, key) {
      if (key === 'autosave-revision-v1')
        throw new DOMException('Storage full', 'QuotaExceededError')
      return original.call(this, value, key)
    }
  })
  await page.locator('.cell-input').first().fill('Not fully saved')
  await page.locator('.cell-input').first().press('Enter')
  await expect(page.getByRole('alert')).toContainText('Autosave could not be written')
  expect(await savedCell(page)).toBe('Previously saved')
  await page.evaluate(() =>
    (window as unknown as { restoreRevisionPut: () => void }).restoreRevisionPut(),
  )
  await page.locator('.cell-input').first().fill('Saved after retry')
  await page.locator('.cell-input').first().press('Enter')
  await expect.poll(() => savedCell(page)).toBe('Saved after retry')
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('does not partially delete a workbook if its revision cannot be written', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await setWorkbook(page, 'Keep this workbook')
  await expect.poll(() => savedCell(page)).toBe('Keep this workbook')
  const error = await page.evaluate(async () => {
    const { deleteAutosave } = await import('/src/utils/projects.ts')
    const original = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (value, key) {
      if (key === 'autosave-revision-v1')
        throw new DOMException('Storage full', 'QuotaExceededError')
      return original.call(this, value, key)
    }
    try {
      await deleteAutosave()
      return 'unexpected success'
    } catch (error) {
      return error instanceof DOMException ? error.name : String(error)
    } finally {
      IDBObjectStore.prototype.put = original
    }
  })
  expect(error).toBe('QuotaExceededError')
  expect(await savedCell(page)).toBe('Keep this workbook')
})

test('keeps the previous workbook if restore cannot write its revision', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await setWorkbook(page, 'Backup version')
  await expect.poll(() => savedCell(page)).toBe('Backup version')
  const backup = await downloadBackup(page)
  await page.getByRole('button', { name: 'Close local backup' }).click()
  await page.getByRole('button', { name: /^Continue / }).click()
  await setWorkbook(page, 'Current version')
  await expect.poll(() => savedCell(page)).toBe('Current version')
  await page.getByRole('link', { name: 'MeanStat home' }).click()
  await page.getByRole('button', { name: 'Local backup' }).click()
  await selectBackup(page, backup)
  await page.addInitScript(() => {
    if (sessionStorage.getItem('fail-restore-revision') !== 'yes') return
    const original = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (value, key) {
      if (
        key === 'autosave-revision-v1' &&
        sessionStorage.getItem('fail-restore-revision') === 'yes'
      ) {
        sessionStorage.removeItem('fail-restore-revision')
        throw new DOMException('Storage full', 'QuotaExceededError')
      }
      return original.call(this, value, key)
    }
  })
  await page.evaluate(() => sessionStorage.setItem('fail-restore-revision', 'yes'))
  page.once('dialog', (dialog) => void dialog.accept())
  await Promise.all([
    page.waitForEvent('framenavigated', { predicate: (frame) => frame === page.mainFrame() }),
    page.getByRole('button', { name: 'Restore complete local backup' }).click(),
  ])
  await expect(page.getByRole('heading', { name: 'Local data recovery' })).toBeVisible({
    timeout: 30_000,
  })
  expect(await savedCell(page)).toBe('Current version')
  await page.getByRole('button', { name: 'Retry restore' }).click()
  await expect.poll(() => savedCell(page)).toBe('Backup version')
})

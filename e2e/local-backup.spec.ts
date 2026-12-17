import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { createDecipheriv, pbkdf2Sync } from 'node:crypto'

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

async function openPortfolio(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: /^(Create a workbook|Continue )/ }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Innovation portfolio', { exact: true }).click()
  await expect(page.getByRole('textbox', { name: 'Title' })).toBeVisible()
}

async function openStickyboard(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: /^(Create a workbook|Continue )/ }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Stickyboard', { exact: true }).click()
  await expect(page.getByRole('textbox', { name: 'Sticky text' })).toBeVisible()
}

async function openStudio(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: /^(Create a workbook|Continue )/ }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Innovation Studio', { exact: true }).click()
  await page
    .getByRole('navigation', { name: 'Innovation workflow' })
    .getByRole('button', { name: /^Experiment/ })
    .click()
  await expect(page.getByRole('textbox', { name: 'Idea to test' })).toBeVisible()
}

async function openQuality(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: /^(Create a workbook|Continue )/ }).click()
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('Quality toolkit')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Quality toolkit/ })
    .click()
  await expect(page.getByRole('textbox', { name: 'Decisions and notes' })).toBeVisible({
    timeout: 20_000,
  })
}

async function openFlowchart(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: /^(Create a workbook|Continue )/ }).click()
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('Flowchart')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Flowchart/ })
    .click()
  await expect(page.getByRole('textbox', { name: 'Diagram name' })).toBeVisible({
    timeout: 20_000,
  })
}

async function holdPortfolioLock(page: Page) {
  await page.evaluate(() => {
    const state = window as unknown as {
      portfolioLockHeld?: boolean
      releasePortfolioLock?: () => void
    }
    void navigator.locks.request('meanstat-innovation-portfolio-v1', async () => {
      state.portfolioLockHeld = true
      await new Promise<void>((resolve) => {
        state.releasePortfolioLock = resolve
      })
    })
  })
  await page.waitForFunction(
    () => (window as unknown as { portfolioLockHeld?: boolean }).portfolioLockHeld,
  )
}

async function releasePortfolioLock(page: Page) {
  await page.evaluate(() =>
    (window as unknown as { releasePortfolioLock: () => void }).releasePortfolioLock(),
  )
}

test('protects simultaneous portfolio edits in separate tabs and exports the unsaved copy', async ({
  page,
  context,
}) => {
  await openPortfolio(page)
  const other = await context.newPage()
  await openPortfolio(other)
  await holdPortfolioLock(page)
  const firstDialog = page.getByRole('dialog', { name: 'Capture, rank and move ideas forward' })
  const secondDialog = other.getByRole('dialog', { name: 'Capture, rank and move ideas forward' })
  await firstDialog.getByRole('textbox', { name: 'Title' }).fill('Idea from first tab')
  await secondDialog.getByRole('textbox', { name: 'Title' }).fill('Idea from second tab')
  await Promise.all([
    firstDialog.getByRole('button', { name: /Add to portfolio/ }).click(),
    secondDialog.getByRole('button', { name: /Add to portfolio/ }).click(),
  ])
  await expect(firstDialog.locator('.innovation-portfolio-list')).toContainText(
    'Idea from first tab',
  )
  await expect(secondDialog.locator('.innovation-portfolio-list')).toContainText(
    'Idea from second tab',
  )
  expect(
    await page.evaluate(() => localStorage.getItem('meanstat-innovation-portfolio-v1')),
  ).toBeNull()
  await releasePortfolioLock(page)
  await expect
    .poll(() =>
      page.evaluate(() => {
        const saved = JSON.parse(localStorage.getItem('meanstat-innovation-portfolio-v1') ?? '{}')
        return saved.ideas?.map((idea: { title: string }) => idea.title)
      }),
    )
    .toHaveLength(1)
  const storedTitle = await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('meanstat-innovation-portfolio-v1') ?? '{}')
    return saved.ideas[0].title as string
  })
  const losingDialog = storedTitle === 'Idea from first tab' ? secondDialog : firstDialog
  const losingPage = storedTitle === 'Idea from first tab' ? other : page
  const unsavedTitle =
    storedTitle === 'Idea from first tab' ? 'Idea from second tab' : 'Idea from first tab'
  await expect(losingDialog.getByRole('alert')).toContainText('has not overwritten')
  const [download] = await Promise.all([
    losingPage.waitForEvent('download'),
    losingDialog.getByRole('button', { name: 'Export this tab’s portfolio (.json)' }).click(),
  ])
  const chunks: Buffer[] = []
  for await (const chunk of await download.createReadStream()) chunks.push(Buffer.from(chunk))
  expect(Buffer.concat(chunks).toString()).toContain(unsavedTitle)
  expect(
    await page.evaluate(() => localStorage.getItem('meanstat-innovation-portfolio-v1')),
  ).toContain(storedTitle)
  expect(
    await page.evaluate(() => localStorage.getItem('meanstat-innovation-portfolio-v1')),
  ).not.toContain(unsavedTitle)
})

test('preserves simultaneous Stickyboard edits and imports the unsaved boards as copies', async ({
  page,
  context,
}) => {
  await openStickyboard(page)
  const other = await context.newPage()
  await openStickyboard(other)
  await page.evaluate(() => {
    const state = window as unknown as { held?: boolean; release?: () => void }
    void navigator.locks.request('meanstat-stickyboards-v1', async () => {
      state.held = true
      await new Promise<void>((resolve) => {
        state.release = resolve
      })
    })
  })
  await page.waitForFunction(() => (window as unknown as { held?: boolean }).held)
  await page.getByRole('textbox', { name: 'Sticky text' }).fill('First tab note')
  await other.getByRole('textbox', { name: 'Sticky text' }).fill('Second tab note')
  await Promise.all([
    page.getByRole('button', { name: /Add sticky/ }).click(),
    other.getByRole('button', { name: /Add sticky/ }).click(),
  ])
  expect(await page.evaluate(() => localStorage.getItem('meanstat-stickyboards-v1'))).toBeNull()
  await page.evaluate(() => (window as unknown as { release: () => void }).release())
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('meanstat-stickyboards-v1')))
    .not.toBeNull()
  const saved = await page.evaluate(() => localStorage.getItem('meanstat-stickyboards-v1'))
  const losingPage = saved?.includes('First tab note') ? other : page
  const unsavedNote = losingPage === page ? 'First tab note' : 'Second tab note'
  await expect(losingPage.getByRole('alert')).toContainText('saved version was not overwritten')
  const [download] = await Promise.all([
    losingPage.waitForEvent('download'),
    losingPage.getByRole('button', { name: 'Export all boards (.json)' }).click(),
  ])
  const chunks: Buffer[] = []
  for await (const chunk of await download.createReadStream()) chunks.push(Buffer.from(chunk))
  const exported = Buffer.concat(chunks)
  expect(exported.toString()).toContain(unsavedNote)
  expect(saved).not.toContain(unsavedNote)

  const recovery = await context.newPage()
  await openStickyboard(recovery)
  await recovery.getByText('Import Stickyboard JSON').click()
  const input = recovery.getByLabel('Add boards from a file')
  await input.setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from('[{"id":"invalid"}]'),
  })
  await expect(recovery.getByRole('alert')).toContainText('Could not import boards')
  expect(await recovery.evaluate(() => localStorage.getItem('meanstat-stickyboards-v1'))).toBe(
    saved,
  )
  await input.setInputFiles({
    name: 'recovery.json',
    mimeType: 'application/json',
    buffer: exported,
  })
  await expect(recovery.getByText(unsavedNote)).toBeVisible()
  await expect
    .poll(() => recovery.evaluate(() => localStorage.getItem('meanstat-stickyboards-v1')))
    .toContain(unsavedNote)
  const combined = await recovery.evaluate(() =>
    JSON.parse(localStorage.getItem('meanstat-stickyboards-v1') ?? '[]'),
  )
  expect(combined).toHaveLength(2)
  expect(new Set(combined.map((board: { id: string }) => board.id)).size).toBe(2)
  expect(JSON.stringify(combined)).toContain(
    saved?.includes('First tab note') ? 'First tab note' : 'Second tab note',
  )
})

test('rejects stale Stickyboard saves without a storage event', async ({ page }) => {
  await openStickyboard(page)
  await page.evaluate(() => localStorage.setItem('meanstat-stickyboards-v1', 'newer data'))
  await page.getByRole('textbox', { name: 'Sticky text' }).fill('Unsaved stale note')
  await page.getByRole('button', { name: /Add sticky/ }).click()
  await expect(page.getByRole('alert')).toContainText('saved version was not overwritten')
  expect(await page.evaluate(() => localStorage.getItem('meanstat-stickyboards-v1'))).toBe(
    'newer data',
  )
  await expect(page.getByRole('button', { name: 'Export all boards (.json)' })).toBeVisible()
})

test('fails closed and offers Stickyboard export when locking is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'locks', { configurable: true, value: undefined })
  })
  await openStickyboard(page)
  await page.getByRole('textbox', { name: 'Sticky text' }).fill('Unsaved note without locking')
  await page.getByRole('button', { name: /Add sticky/ }).click()
  await expect(page.getByRole('alert')).toContainText('cannot safely coordinate Stickyboard writes')
  await page.getByRole('button', { name: 'New board' }).click()
  await page.getByRole('textbox', { name: 'Sticky text' }).fill('Another unsaved board')
  await page.getByRole('button', { name: /Add sticky/ }).click()
  expect(await page.evaluate(() => localStorage.getItem('meanstat-stickyboards-v1'))).toBeNull()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export all boards (.json)' }).click(),
  ])
  const chunks: Buffer[] = []
  for await (const chunk of await download.createReadStream()) chunks.push(Buffer.from(chunk))
  const content = Buffer.concat(chunks).toString()
  expect(content).toContain('Unsaved note without locking')
  expect(content).toContain('Another unsaved board')
  expect(JSON.parse(content)).toHaveLength(2)
})

test('retry detects newer Stickyboard data and blocks complete backup', async ({ page }) => {
  await openStickyboard(page)
  await page.evaluate(() => {
    const original = Storage.prototype.setItem
    ;(window as unknown as { restoreSetItem: () => void }).restoreSetItem = () => {
      Storage.prototype.setItem = original
    }
    Storage.prototype.setItem = function (key, value) {
      if (key === 'meanstat-stickyboards-v1') throw new DOMException('Full', 'QuotaExceededError')
      return original.call(this, key, value)
    }
  })
  await page.getByRole('textbox', { name: 'Sticky text' }).fill('Unsaved note after quota error')
  await page.getByRole('button', { name: /Add sticky/ }).click()
  await expect(page.getByRole('alert')).toContainText('Could not save Stickyboard')
  await page.evaluate(() => {
    ;(window as unknown as { restoreSetItem: () => void }).restoreSetItem()
    localStorage.setItem('meanstat-stickyboards-v1', 'newer data')
  })
  await page.getByRole('button', { name: 'Retry saving' }).click()
  await expect(page.getByRole('alert')).toContainText('saved version was not overwritten')
  expect(await page.evaluate(() => localStorage.getItem('meanstat-stickyboards-v1'))).toBe(
    'newer data',
  )
  await page.getByRole('button', { name: 'Close Stickyboard' }).click()
  page.once('dialog', (dialog) => void dialog.accept())
  await page.getByRole('link', { name: 'MeanStat home' }).click()
  await page.getByRole('button', { name: 'Local backup' }).click()
  await page.getByRole('button', { name: 'Download complete backup (.json)' }).click()
  await expect(page.getByRole('dialog')).toContainText('Resolve the local storage errors')
})

test('complete backup waits for a pending Stickyboard save', async ({ page }) => {
  await openStickyboard(page)
  await page.evaluate(() => {
    const state = window as unknown as { held?: boolean; release?: () => void }
    void navigator.locks.request('meanstat-stickyboards-v1', async () => {
      state.held = true
      await new Promise<void>((resolve) => {
        state.release = resolve
      })
    })
  })
  await page.waitForFunction(() => (window as unknown as { held?: boolean }).held)
  await page.getByRole('textbox', { name: 'Sticky text' }).fill('Pending Stickyboard note')
  await page.getByRole('button', { name: /Add sticky/ }).click()
  await expect(page.getByText('Pending Stickyboard note')).toBeVisible()
  await page.getByRole('button', { name: 'Close Stickyboard' }).click()
  page.once('dialog', (dialog) => void dialog.accept())
  await page.getByRole('link', { name: 'MeanStat home' }).click()
  await page.getByRole('button', { name: 'Local backup' }).click()
  const button = page.getByRole('button', { name: 'Download complete backup (.json)' })
  const download = page.waitForEvent('download')
  await button.click()
  await expect(button).toBeDisabled()
  await page.evaluate(() => (window as unknown as { release: () => void }).release())
  const chunks: Buffer[] = []
  for await (const chunk of await (await download).createReadStream())
    chunks.push(Buffer.from(chunk))
  expect(Buffer.concat(chunks).toString()).toContain('Pending Stickyboard note')
})

test('protects simultaneous Studio edits and recovers the exported project', async ({
  page,
  context,
}) => {
  await openStudio(page)
  const other = await context.newPage()
  await openStudio(other)
  await page.evaluate(() => {
    const state = window as unknown as { studioHeld?: boolean; releaseStudio?: () => void }
    void navigator.locks.request('meanstat-innovation-workbench-v1', async () => {
      state.studioHeld = true
      await new Promise<void>((resolve) => {
        state.releaseStudio = resolve
      })
    })
  })
  await page.waitForFunction(() => (window as unknown as { studioHeld?: boolean }).studioHeld)
  await Promise.all([
    page.getByRole('textbox', { name: 'Idea to test' }).fill('First Studio idea'),
    other.getByRole('textbox', { name: 'Idea to test' }).fill('Second Studio idea'),
  ])
  expect(
    await page.evaluate(() => localStorage.getItem('meanstat-innovation-workbench-v1')),
  ).toBeNull()
  await page.evaluate(() => (window as unknown as { releaseStudio: () => void }).releaseStudio())
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('meanstat-innovation-workbench-v1')))
    .not.toBeNull()
  const saved = await page.evaluate(() => localStorage.getItem('meanstat-innovation-workbench-v1'))
  const loser = saved?.includes('First Studio idea') ? other : page
  const lostIdea = loser === page ? 'First Studio idea' : 'Second Studio idea'
  await expect(loser.getByRole('alert')).toContainText('saved version was not overwritten')
  const [download] = await Promise.all([
    loser.waitForEvent('download'),
    loser.getByRole('button', { name: 'Export this Studio project (.json)' }).click(),
  ])
  const chunks: Buffer[] = []
  for await (const chunk of await download.createReadStream()) chunks.push(Buffer.from(chunk))
  const exported = Buffer.concat(chunks)
  expect(exported.toString()).toContain(lostIdea)
  expect(saved).not.toContain(lostIdea)

  const recovery = await context.newPage()
  await openStudio(recovery)
  await recovery.getByText('Project recovery and JSON').click()
  const input = recovery.getByLabel('Replace project from Studio JSON')
  await input.setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"id":"invalid"}'),
  })
  await expect(recovery.getByRole('alert')).toContainText('Could not import the project')
  expect(
    await recovery.evaluate(() => localStorage.getItem('meanstat-innovation-workbench-v1')),
  ).toBe(saved)
  recovery.once('dialog', (dialog) => void dialog.dismiss())
  await input.setInputFiles({ name: 'studio.json', mimeType: 'application/json', buffer: exported })
  expect(
    await recovery.evaluate(() => localStorage.getItem('meanstat-innovation-workbench-v1')),
  ).toBe(saved)
  recovery.once('dialog', (dialog) => void dialog.accept())
  await input.setInputFiles({ name: 'studio.json', mimeType: 'application/json', buffer: exported })
  await expect(recovery.getByRole('textbox', { name: 'Idea to test' })).toHaveValue(lostIdea)
  await expect
    .poll(() => recovery.evaluate(() => localStorage.getItem('meanstat-innovation-workbench-v1')))
    .toContain(lostIdea)
})

test('retries a transient Studio storage failure without losing its changes', async ({ page }) => {
  await openStudio(page)
  await page.evaluate(() => {
    const original = Storage.prototype.setItem
    ;(window as unknown as { restoreSetItem: () => void }).restoreSetItem = () => {
      Storage.prototype.setItem = original
    }
    Storage.prototype.setItem = function (key, value) {
      if (key === 'meanstat-innovation-workbench-v1')
        throw new DOMException('Full', 'QuotaExceededError')
      return original.call(this, key, value)
    }
  })
  await page.getByRole('textbox', { name: 'Idea to test' }).fill('Studio idea after retry')
  await expect(page.getByRole('alert')).toContainText('Could not save Innovation Studio')
  await page.evaluate(() => (window as unknown as { restoreSetItem: () => void }).restoreSetItem())
  await page.getByRole('button', { name: 'Retry saving' }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('meanstat-innovation-workbench-v1')))
    .toContain('Studio idea after retry')
})

test('rejects a stale Studio retry after a transient storage error', async ({ page }) => {
  await openStudio(page)
  await page.evaluate(() => {
    const original = Storage.prototype.setItem
    ;(window as unknown as { restoreSetItem: () => void }).restoreSetItem = () => {
      Storage.prototype.setItem = original
    }
    Storage.prototype.setItem = function (key, value) {
      if (key === 'meanstat-innovation-workbench-v1')
        throw new DOMException('Full', 'QuotaExceededError')
      return original.call(this, key, value)
    }
  })
  await page.getByRole('textbox', { name: 'Idea to test' }).fill('Unsaved Studio idea')
  await expect(page.getByRole('alert')).toContainText('Could not save Innovation Studio')
  await page.evaluate(() => {
    ;(window as unknown as { restoreSetItem: () => void }).restoreSetItem()
    localStorage.setItem('meanstat-innovation-workbench-v1', 'newer data')
  })
  await page.getByRole('button', { name: 'Retry saving' }).click()
  await expect(page.getByRole('alert')).toContainText('saved version was not overwritten')
  expect(await page.evaluate(() => localStorage.getItem('meanstat-innovation-workbench-v1'))).toBe(
    'newer data',
  )
  await expect(
    page.getByRole('button', { name: 'Export this Studio project (.json)' }),
  ).toBeVisible()
})

test('fails closed for Studio edits without Web Locks', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'locks', { configurable: true, value: undefined })
  })
  await openStudio(page)
  await page.getByRole('textbox', { name: 'Idea to test' }).fill('Unsaved Studio idea')
  await expect(page.getByRole('alert')).toContainText('cannot safely coordinate Innovation Studio')
  expect(
    await page.evaluate(() => localStorage.getItem('meanstat-innovation-workbench-v1')),
  ).toBeNull()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export this Studio project (.json)' }).click(),
  ])
  const chunks: Buffer[] = []
  for await (const chunk of await download.createReadStream()) chunks.push(Buffer.from(chunk))
  expect(Buffer.concat(chunks).toString()).toContain('Unsaved Studio idea')
})

test('preserves invalid Studio data instead of overwriting it', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() =>
    localStorage.setItem('meanstat-innovation-workbench-v1', '{"id":"broken"}'),
  )
  await openStudio(page)
  await expect(page.getByRole('alert')).toContainText('Existing data was not overwritten')
  await page.getByRole('textbox', { name: 'Idea to test' }).fill('Draft after invalid data')
  expect(await page.evaluate(() => localStorage.getItem('meanstat-innovation-workbench-v1'))).toBe(
    '{"id":"broken"}',
  )
  await expect(
    page.getByRole('button', { name: 'Export this Studio project (.json)' }),
  ).toBeVisible()
})

test('complete backup waits for a pending Studio save', async ({ page }) => {
  await openStudio(page)
  await page.evaluate(() => {
    const state = window as unknown as { studioHeld?: boolean; releaseStudio?: () => void }
    void navigator.locks.request('meanstat-innovation-workbench-v1', async () => {
      state.studioHeld = true
      await new Promise<void>((resolve) => {
        state.releaseStudio = resolve
      })
    })
  })
  await page.waitForFunction(() => (window as unknown as { studioHeld?: boolean }).studioHeld)
  await page.getByRole('textbox', { name: 'Idea to test' }).fill('Pending Studio idea')
  await page.getByRole('button', { name: 'Close Innovation Studio' }).click()
  page.once('dialog', (dialog) => void dialog.accept())
  await page.getByRole('link', { name: 'MeanStat home' }).click()
  await page.getByRole('button', { name: 'Local backup' }).click()
  const button = page.getByRole('button', { name: 'Download complete backup (.json)' })
  const download = page.waitForEvent('download')
  await button.click()
  await expect(button).toBeDisabled()
  await page.evaluate(() => (window as unknown as { releaseStudio: () => void }).releaseStudio())
  const chunks: Buffer[] = []
  for await (const chunk of await (await download).createReadStream())
    chunks.push(Buffer.from(chunk))
  expect(Buffer.concat(chunks).toString()).toContain('Pending Studio idea')
})

test('protects simultaneous quality edits and recovers the exported workspace', async ({
  page,
  context,
}) => {
  await openQuality(page)
  const other = await context.newPage()
  await openQuality(other)
  await page.evaluate(() => {
    const state = window as unknown as { qualityHeld?: boolean; releaseQuality?: () => void }
    void navigator.locks.request('meanstat-quality-workspace', async () => {
      state.qualityHeld = true
      await new Promise<void>((resolve) => {
        state.releaseQuality = resolve
      })
    })
  })
  await page.waitForFunction(() => (window as unknown as { qualityHeld?: boolean }).qualityHeld)
  await Promise.all([
    page.getByRole('textbox', { name: 'Decisions and notes' }).fill('First quality note'),
    other.getByRole('textbox', { name: 'Decisions and notes' }).fill('Second quality note'),
  ])
  expect(await page.evaluate(() => localStorage.getItem('meanstat-quality-workspace'))).toBeNull()
  await page.evaluate(() => (window as unknown as { releaseQuality: () => void }).releaseQuality())
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('meanstat-quality-workspace')))
    .not.toBeNull()
  const saved = await page.evaluate(() => localStorage.getItem('meanstat-quality-workspace'))
  const loser = saved?.includes('First quality note') ? other : page
  const lostNote = loser === page ? 'First quality note' : 'Second quality note'
  await expect(loser.getByRole('alert')).toContainText('saved version was not overwritten')
  const [download] = await Promise.all([
    loser.waitForEvent('download'),
    loser.getByRole('button', { name: 'Export quality workspace (.json)' }).click(),
  ])
  const chunks: Buffer[] = []
  for await (const chunk of await download.createReadStream()) chunks.push(Buffer.from(chunk))
  const exported = Buffer.concat(chunks)
  expect(exported.toString()).toContain(lostNote)
  expect(saved).not.toContain(lostNote)

  const recovery = await context.newPage()
  await openQuality(recovery)
  await recovery.getByText('Workspace recovery and JSON').click()
  const input = recovery.getByLabel('Replace workspace from quality JSON')
  const malformed = JSON.parse(exported.toString())
  malformed.dmaicTools.faultTreeNodes = [{ id: 'bad', kind: 'and' }]
  await input.setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(malformed)),
  })
  await expect(recovery.getByRole('alert')).toContainText('Could not import the workspace')
  expect(await recovery.evaluate(() => localStorage.getItem('meanstat-quality-workspace'))).toBe(
    saved,
  )
  const valid = JSON.parse(exported.toString())
  valid.dmaicTools.relationLinks = [{ id: 'link', fromId: 'one', toId: 'two' }]
  valid.dmaicTools.faultTreeNodes = [
    { id: 'node', parentId: '', label: 'Failure', kind: 'event', probability: 0.1 },
  ]
  const content = Buffer.from(JSON.stringify(valid))
  recovery.once('dialog', (dialog) => void dialog.dismiss())
  await input.setInputFiles({ name: 'quality.json', mimeType: 'application/json', buffer: content })
  expect(await recovery.evaluate(() => localStorage.getItem('meanstat-quality-workspace'))).toBe(
    saved,
  )
  recovery.once('dialog', (dialog) => void dialog.accept())
  await input.setInputFiles({ name: 'quality.json', mimeType: 'application/json', buffer: content })
  await expect(recovery.getByRole('textbox', { name: 'Decisions and notes' })).toHaveValue(lostNote)
  await expect
    .poll(() => recovery.evaluate(() => localStorage.getItem('meanstat-quality-workspace')))
    .toContain(lostNote)
})

test('retries quality storage failures and rejects stale retries', async ({ page }) => {
  await openQuality(page)
  await page.evaluate(() => {
    const original = Storage.prototype.setItem
    ;(window as unknown as { restoreSetItem: () => void; failQuality: () => void }).restoreSetItem =
      () => {
        Storage.prototype.setItem = original
      }
    ;(window as unknown as { failQuality: () => void }).failQuality = () => {
      Storage.prototype.setItem = function (key, value) {
        if (key === 'meanstat-quality-workspace')
          throw new DOMException('Full', 'QuotaExceededError')
        return original.call(this, key, value)
      }
    }
    ;(window as unknown as { failQuality: () => void }).failQuality()
  })
  const notes = page.getByRole('textbox', { name: 'Decisions and notes' })
  await notes.fill('Quality after retry')
  await expect(page.getByRole('alert')).toContainText('Could not save the quality workspace')
  await page.evaluate(() => (window as unknown as { restoreSetItem: () => void }).restoreSetItem())
  await page.getByRole('button', { name: 'Retry saving' }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('meanstat-quality-workspace')))
    .toContain('Quality after retry')
  await page.evaluate(() => (window as unknown as { failQuality: () => void }).failQuality())
  await notes.fill('Unsaved stale quality note')
  await expect(page.getByRole('alert')).toContainText('Could not save the quality workspace')
  await page.evaluate(() => {
    ;(window as unknown as { restoreSetItem: () => void }).restoreSetItem()
    localStorage.setItem('meanstat-quality-workspace', 'newer data')
  })
  await page.getByRole('button', { name: 'Retry saving' }).click()
  await expect(page.getByRole('alert')).toContainText('saved version was not overwritten')
  expect(await page.evaluate(() => localStorage.getItem('meanstat-quality-workspace'))).toBe(
    'newer data',
  )
})

test('fails closed for quality edits without Web Locks', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'locks', { configurable: true, value: undefined })
  })
  await openQuality(page)
  await page.getByRole('textbox', { name: 'Decisions and notes' }).fill('Unsaved quality note')
  await expect(page.getByRole('alert')).toContainText('cannot safely coordinate quality')
  expect(await page.evaluate(() => localStorage.getItem('meanstat-quality-workspace'))).toBeNull()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export quality workspace (.json)' }).click(),
  ])
  const chunks: Buffer[] = []
  for await (const chunk of await download.createReadStream()) chunks.push(Buffer.from(chunk))
  expect(Buffer.concat(chunks).toString()).toContain('Unsaved quality note')
})

test('preserves invalid quality data and migrates legacy quality data only after editing', async ({
  page,
}) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.setItem('meanstat-quality-workspace', '{broken'))
  await openQuality(page)
  await expect(page.getByRole('alert')).toContainText('Existing data was not overwritten')
  await page.getByRole('textbox', { name: 'Decisions and notes' }).fill('Draft after invalid data')
  expect(await page.evaluate(() => localStorage.getItem('meanstat-quality-workspace'))).toBe(
    '{broken',
  )
  page.once('dialog', (dialog) => void dialog.accept())
  await page.goto('/')
  await page.evaluate(() => {
    localStorage.removeItem('meanstat-quality-workspace')
    localStorage.setItem(
      'statlab-quality-workspace',
      JSON.stringify({ dmaicPhaseNotes: { Define: 'Legacy quality note' } }),
    )
  })
  await openQuality(page)
  const notes = page.getByRole('textbox', { name: 'Decisions and notes' })
  await expect(notes).toHaveValue('Legacy quality note')
  expect(await page.evaluate(() => localStorage.getItem('meanstat-quality-workspace'))).toBeNull()
  await notes.fill('Updated legacy note')
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('meanstat-quality-workspace')))
    .toContain('Updated legacy note')
  expect(await page.evaluate(() => localStorage.getItem('statlab-quality-workspace'))).toContain(
    'Legacy quality note',
  )
})

test('complete backup waits for a pending quality save', async ({ page }) => {
  await openQuality(page)
  await page.evaluate(() => {
    const state = window as unknown as { qualityHeld?: boolean; releaseQuality?: () => void }
    void navigator.locks.request('meanstat-quality-workspace', async () => {
      state.qualityHeld = true
      await new Promise<void>((resolve) => {
        state.releaseQuality = resolve
      })
    })
  })
  await page.waitForFunction(() => (window as unknown as { qualityHeld?: boolean }).qualityHeld)
  await page.getByRole('textbox', { name: 'Decisions and notes' }).fill('Pending quality note')
  await page.getByRole('button', { name: 'Close dialog' }).click()
  page.once('dialog', (dialog) => void dialog.accept())
  await page.getByRole('link', { name: 'MeanStat home' }).click()
  await page.getByRole('button', { name: 'Local backup' }).click()
  const button = page.getByRole('button', { name: 'Download complete backup (.json)' })
  const download = page.waitForEvent('download')
  await button.click()
  await expect(button).toBeDisabled()
  await page.evaluate(() => (window as unknown as { releaseQuality: () => void }).releaseQuality())
  const chunks: Buffer[] = []
  for await (const chunk of await (await download).createReadStream())
    chunks.push(Buffer.from(chunk))
  expect(Buffer.concat(chunks).toString()).toContain('Pending quality note')
})

test('preserves simultaneous flowchart edits and imports exported diagrams as copies', async ({
  page,
  context,
}) => {
  await openFlowchart(page)
  const other = await context.newPage()
  await openFlowchart(other)
  await page.evaluate(() => {
    const state = window as unknown as { flowHeld?: boolean; releaseFlow?: () => void }
    void navigator.locks.request('meanstat-flowcharts-v2', async () => {
      state.flowHeld = true
      await new Promise<void>((resolve) => {
        state.releaseFlow = resolve
      })
    })
  })
  await page.waitForFunction(() => (window as unknown as { flowHeld?: boolean }).flowHeld)
  await Promise.all([
    page.getByRole('textbox', { name: 'Diagram name' }).fill('First flowchart'),
    other.getByRole('textbox', { name: 'Diagram name' }).fill('Second flowchart'),
  ])
  expect(await page.evaluate(() => localStorage.getItem('meanstat-flowcharts-v2'))).toBeNull()
  await page.evaluate(() => (window as unknown as { releaseFlow: () => void }).releaseFlow())
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('meanstat-flowcharts-v2')))
    .not.toBeNull()
  const saved = await page.evaluate(() => localStorage.getItem('meanstat-flowcharts-v2'))
  const loser = saved?.includes('First flowchart') ? other : page
  const lostTitle = loser === page ? 'First flowchart' : 'Second flowchart'
  await expect(loser.getByRole('alert')).toContainText('saved version was not overwritten')
  const [download] = await Promise.all([
    loser.waitForEvent('download'),
    loser.getByRole('button', { name: 'Export all diagrams (.json)' }).click(),
  ])
  const chunks: Buffer[] = []
  for await (const chunk of await download.createReadStream()) chunks.push(Buffer.from(chunk))
  const exported = Buffer.concat(chunks)
  expect(exported.toString()).toContain(lostTitle)
  expect(saved).not.toContain(lostTitle)

  const recovery = await context.newPage()
  await openFlowchart(recovery)
  await recovery.getByText('Import and recovery').click()
  const accessibility = await new AxeBuilder({ page: recovery })
    .include('details.flow-recovery')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(accessibility.violations).toEqual([])
  const input = recovery.getByLabel('Add diagrams from JSON')
  await input.setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version":2,"activeBoardId":"x","boards":[{"id":"x"}]}'),
  })
  await expect(recovery.getByRole('alert')).toContainText('Could not import diagrams')
  expect(await recovery.evaluate(() => localStorage.getItem('meanstat-flowcharts-v2'))).toBe(saved)
  await input.setInputFiles({
    name: 'flowcharts.json',
    mimeType: 'application/json',
    buffer: exported,
  })
  await expect(recovery.getByRole('combobox', { name: 'Choose diagram' })).toContainText(lostTitle)
  await expect
    .poll(() => recovery.evaluate(() => localStorage.getItem('meanstat-flowcharts-v2')))
    .toContain(lostTitle)
  const combined = await recovery.evaluate(() =>
    JSON.parse(localStorage.getItem('meanstat-flowcharts-v2') ?? '{}'),
  )
  expect(combined.boards).toHaveLength(2)
  expect(new Set(combined.boards.map((board: { id: string }) => board.id)).size).toBe(2)
})

test('fails closed for flowchart edits without Web Locks', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'locks', { configurable: true, value: undefined })
  })
  await openFlowchart(page)
  await page.getByRole('textbox', { name: 'Diagram name' }).fill('Unsaved flowchart')
  await expect(page.getByRole('alert')).toContainText('cannot safely coordinate flowchart writes')
  expect(await page.evaluate(() => localStorage.getItem('meanstat-flowcharts-v2'))).toBeNull()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export all diagrams (.json)' }).click(),
  ])
  const chunks: Buffer[] = []
  for await (const chunk of await download.createReadStream()) chunks.push(Buffer.from(chunk))
  expect(Buffer.concat(chunks).toString()).toContain('Unsaved flowchart')
})

test('imports populated flowchart exports without changing the existing diagram', async ({
  page,
}) => {
  await openFlowchart(page)
  await page.getByRole('button', { name: 'New diagram' }).click()
  await page.getByRole('button', { name: 'Mind map' }).click()
  await expect(page.locator('.react-flow__node')).toHaveCount(5)
  await expect
    .poll(() =>
      page.evaluate(() => {
        const document = JSON.parse(localStorage.getItem('meanstat-flowcharts-v2') ?? '{}')
        return document.boards?.some((board: { nodes: unknown[] }) => board.nodes.length === 5)
      }),
    )
    .toBe(true)
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export diagram' }).click(),
  ])
  const chunks: Buffer[] = []
  for await (const chunk of await download.createReadStream()) chunks.push(Buffer.from(chunk))
  const exported = Buffer.concat(chunks)
  const original = JSON.parse(exported.toString())
  expect(original.nodes).toHaveLength(5)
  expect(original.edges).toHaveLength(4)
  await page.getByText('Import and recovery').click()
  await page.getByLabel('Add diagrams from JSON').setInputFiles({
    name: 'mindmap.json',
    mimeType: 'application/json',
    buffer: exported,
  })
  await expect
    .poll(() =>
      page.evaluate(() => {
        const document = JSON.parse(localStorage.getItem('meanstat-flowcharts-v2') ?? '{}')
        return document.boards?.filter((board: { nodes: unknown[] }) => board.nodes.length === 5)
          .length
      }),
    )
    .toBe(2)
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('meanstat-flowcharts-v2') ?? '{}'),
  )
  const copies = saved.boards.filter((board: { nodes: unknown[] }) => board.nodes.length === 5)
  expect(copies[0].id).not.toBe(copies[1].id)
  expect(copies[1].nodes).toEqual(original.nodes)
  expect(copies[1].edges).toEqual(original.edges)
})

test('retries flowchart storage failures without overwriting newer data', async ({ page }) => {
  await openFlowchart(page)
  await page.evaluate(() => {
    const original = Storage.prototype.setItem
    ;(window as unknown as { restoreSetItem: () => void }).restoreSetItem = () => {
      Storage.prototype.setItem = original
    }
    Storage.prototype.setItem = function (key, value) {
      if (key === 'meanstat-flowcharts-v2') throw new DOMException('Full', 'QuotaExceededError')
      return original.call(this, key, value)
    }
  })
  await page.getByRole('textbox', { name: 'Diagram name' }).fill('Unsaved diagram')
  await expect(page.getByRole('alert')).toContainText('Could not save flowcharts')
  await page.evaluate(() => {
    ;(window as unknown as { restoreSetItem: () => void }).restoreSetItem()
    localStorage.setItem('meanstat-flowcharts-v2', 'newer data')
  })
  await page.getByRole('button', { name: 'Retry saving' }).click()
  await expect(page.getByRole('alert')).toContainText('saved version was not overwritten')
  expect(await page.evaluate(() => localStorage.getItem('meanstat-flowcharts-v2'))).toBe(
    'newer data',
  )
})

test('loads legacy flowcharts without writing a new copy until edited', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() =>
    localStorage.setItem(
      'meanstat-flowchart-v1',
      JSON.stringify({ version: 1, title: 'Legacy diagram', nodes: [], edges: [] }),
    ),
  )
  await openFlowchart(page)
  await expect(page.getByRole('textbox', { name: 'Diagram name' })).toHaveValue('Legacy diagram')
  expect(await page.evaluate(() => localStorage.getItem('meanstat-flowcharts-v2'))).toBeNull()
  await page.getByRole('textbox', { name: 'Diagram name' }).fill('Edited legacy diagram')
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('meanstat-flowcharts-v2')))
    .toContain('Edited legacy diagram')
})

test('retries a transient flowchart quota error successfully', async ({ page }) => {
  await openFlowchart(page)
  await page.evaluate(() => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'meanstat-flowcharts-v2') {
        Storage.prototype.setItem = original
        throw new DOMException('Full', 'QuotaExceededError')
      }
      return original.call(this, key, value)
    }
  })
  await page.getByRole('textbox', { name: 'Diagram name' }).fill('Recovered diagram')
  await expect(page.getByRole('alert')).toContainText('Could not save flowcharts')
  await page.getByRole('button', { name: 'Retry saving' }).click()
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('meanstat-flowcharts-v2')))
    .toContain('Recovered diagram')
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('complete backup includes a flowchart after its pending save finishes', async ({ page }) => {
  await openFlowchart(page)
  await page.evaluate(() => {
    const state = window as unknown as { flowHeld?: boolean; releaseFlow?: () => void }
    void navigator.locks.request('meanstat-flowcharts-v2', async () => {
      state.flowHeld = true
      await new Promise<void>((resolve) => {
        state.releaseFlow = resolve
      })
    })
  })
  await page.waitForFunction(() => (window as unknown as { flowHeld?: boolean }).flowHeld)
  await page.getByRole('textbox', { name: 'Diagram name' }).fill('Pending flowchart')
  await page.getByRole('button', { name: 'Close diagram' }).click()
  await expect(page.getByRole('alert')).toContainText('Wait for local saving')
  await page.evaluate(() => (window as unknown as { releaseFlow: () => void }).releaseFlow())
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('meanstat-flowcharts-v2')))
    .toContain('Pending flowchart')
  await page.getByRole('button', { name: 'Close diagram' }).click()
  await page.getByRole('link', { name: 'MeanStat home' }).click()
  await page.getByRole('button', { name: 'Local backup' }).click()
  const button = page.getByRole('button', { name: 'Download complete backup (.json)' })
  const download = page.waitForEvent('download')
  await button.click()
  const chunks: Buffer[] = []
  for await (const chunk of await (await download).createReadStream())
    chunks.push(Buffer.from(chunk))
  expect(Buffer.concat(chunks).toString()).toContain('Pending flowchart')
})

test('exports and restores a large encrypted workbook and local tool data', async ({ page }) => {
  test.setTimeout(240_000)
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.evaluate(async () => {
    const { useWorkbookStore } = await import('/src/store/workbook.ts')
    const padding = 'large-backup-data-'.repeat(35)
    const rows = Array.from({ length: 20_000 }, (_, index) => ({
      C1: `${index}:${padding}`,
    }))
    useWorkbookStore.getState().replaceData([{ id: 'C1', name: 'Value', type: 'text' }], rows)
    localStorage.setItem(
      'meanstat-stickyboards-v1',
      JSON.stringify([
        {
          id: 'large-backup-board',
          title: 'Saved local board',
          notes: [],
          texts: [],
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ]),
    )
  })

  await expect(page.locator('.statusbar')).toContainText('Workbook saved locally', {
    timeout: 60_000,
  })
  await page.getByRole('link', { name: 'MeanStat home' }).click()
  await page.getByRole('button', { name: 'Local backup' }).click()
  const panel = page.locator('.local-backup-panel')
  const password = 'large backup test password'
  await panel.getByLabel('Encryption password (at least 12 characters)').fill(password)
  await panel.getByLabel('Confirm encryption password').fill(password)
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 90_000 }),
    panel.getByRole('button', { name: 'Download encrypted complete backup (.json)' }).click(),
  ])
  const chunks: Buffer[] = []
  for await (const chunk of await download.createReadStream()) chunks.push(Buffer.from(chunk))
  const backup = Buffer.concat(chunks)
  expect(backup.length).toBeGreaterThan(10 * 1024 * 1024)
  expect(backup.includes(Buffer.from('large-backup-data-'))).toBe(false)
  await page.getByRole('button', { name: 'Close local backup' }).click()
  await page.getByRole('button', { name: /^Continue / }).click()
  await setWorkbook(page, 'Replacement value')
  await page.evaluate(() => localStorage.removeItem('meanstat-stickyboards-v1'))
  await page.getByRole('link', { name: 'MeanStat home' }).click()
  await page.getByRole('button', { name: 'Local backup' }).click()
  await selectBackup(page, backup)
  await panel.getByLabel('Backup password', { exact: true }).fill(password)
  await panel.getByRole('button', { name: 'Unlock backup' }).click()
  await expect(panel.getByText(/1 worksheets/)).toBeVisible({ timeout: 90_000 })
  page.once('dialog', (dialog) => void dialog.accept())
  await Promise.all([
    page.waitForEvent('load', { timeout: 90_000 }),
    panel.getByRole('button', { name: 'Restore complete local backup' }).click(),
  ])
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const request = indexedDB.open('meanstat-projects', 1)
          const db = await new Promise<IDBDatabase>((resolve, reject) => {
            request.onsuccess = () => resolve(request.result)
            request.onerror = () => reject(request.error)
          })
          try {
            const read = db.transaction('workbooks').objectStore('workbooks').get('autosave')
            const saved = await new Promise<{
              sheets: { rows: { C1: string }[] }[]
            }>((resolve, reject) => {
              read.onsuccess = () => resolve(read.result)
              read.onerror = () => reject(read.error)
            })
            const rows = saved.sheets[0].rows
            return { count: rows.length, first: rows[0].C1, last: rows.at(-1)?.C1 }
          } finally {
            db.close()
          }
        }),
      { timeout: 90_000 },
    )
    .toEqual({
      count: 20_000,
      first: `0:${'large-backup-data-'.repeat(35)}`,
      last: `19999:${'large-backup-data-'.repeat(35)}`,
    })
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('meanstat-stickyboards-v1')))
    .toContain('Saved local board')
})

test('does not close a flowchart while its save is queued', async ({ page }) => {
  await openFlowchart(page)
  await page.evaluate(() => {
    const state = window as unknown as { flowLockHeld?: boolean; releaseFlowLock?: () => void }
    void navigator.locks.request('meanstat-flowcharts-v2', async () => {
      state.flowLockHeld = true
      await new Promise<void>((resolve) => {
        state.releaseFlowLock = resolve
      })
    })
  })
  await page.waitForFunction(() => (window as unknown as { flowLockHeld?: boolean }).flowLockHeld)
  await page.getByRole('textbox', { name: 'Diagram name' }).fill('Queued diagram')
  await page.getByRole('button', { name: 'Close diagram' }).click()
  await expect(page.getByRole('alert')).toContainText('Wait for local saving')
  await page.evaluate(() =>
    (window as unknown as { releaseFlowLock: () => void }).releaseFlowLock(),
  )
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('meanstat-flowcharts-v2')))
    .toContain('Queued diagram')
  await page.getByRole('button', { name: 'Close diagram' }).click()
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('Flowchart')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Flowchart/ })
    .click()
  await expect(page.getByRole('textbox', { name: 'Diagram name' })).toHaveValue('Queued diagram')
})

test('preserves a conflicting dashboard model in a restorable recovery backup', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  const other = await context.newPage()
  await other.goto('/')
  await other.getByRole('button', { name: /^(Create a workbook|Continue )/ }).click()
  for (const tab of [page, other]) {
    await tab.locator('.nav-item').filter({ hasText: 'Dashboard' }).click()
    await tab.getByRole('button', { name: 'Model' }).click()
  }
  await page.getByRole('checkbox', { name: 'Mobile report layout' }).check()
  await expect
    .poll(() =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem('meanstat-dashboard-model') ?? '{}').mobileLayout,
      ),
    )
    .toBe(true)
  await other.getByRole('textbox', { name: 'Measure name' }).fill('Unsaved measure')
  await other.getByRole('button', { name: 'Add measure' }).click()
  await expect(other.locator('.status-storage-warning')).toBeVisible()
  expect(
    await other.evaluate(
      () => JSON.parse(localStorage.getItem('meanstat-dashboard-model') ?? '{}').mobileLayout,
    ),
  ).toBe(true)
  await other.getByRole('button', { name: 'Close dashboard' }).click()
  other.once('dialog', (dialog) => void dialog.accept())
  await other.getByRole('link', { name: 'MeanStat home' }).click()
  await other.getByRole('button', { name: 'Local backup' }).click()
  const panel = other.locator('.local-backup-panel')
  const [download] = await Promise.all([
    other.waitForEvent('download'),
    panel.getByRole('button', { name: 'Download unencrypted recovery backup (.json)' }).click(),
  ])
  const chunks: Buffer[] = []
  for await (const chunk of await download.createReadStream()) chunks.push(Buffer.from(chunk))
  const backup = Buffer.concat(chunks)
  const payload = JSON.parse(JSON.parse(backup.toString()).payload)
  const model = JSON.parse(payload.storage['meanstat-dashboard-model'])
  expect(model.mobileLayout).toBe(false)
  expect(model.measures).toEqual([{ name: 'Unsaved measure', expression: '[Sales] * 1.1' }])
  await page.close()
  await selectBackup(other, backup)
  await expect(panel.getByText(/1 worksheets/)).toBeVisible()
  other.once('dialog', (dialog) => void dialog.accept())
  await Promise.all([
    other.waitForEvent('load'),
    panel.getByRole('button', { name: 'Restore complete local backup' }).click(),
  ])
  await expect
    .poll(() =>
      other.evaluate(
        () => JSON.parse(localStorage.getItem('meanstat-dashboard-model') ?? '{}').measures,
      ),
    )
    .toEqual([{ name: 'Unsaved measure', expression: '[Sales] * 1.1' }])
})

test('preserves conflicting report settings in a recovery backup', async ({ page, context }) => {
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
  await page.waitForFunction(() => localStorage.getItem('meanstat-analysis-history') !== null)
  const other = await context.newPage()
  await other.goto('/')
  await other.getByRole('button', { name: /^Continue / }).click()
  for (const tab of [page, other]) {
    await tab.locator('.session-panel').getByRole('button', { name: 'Report', exact: true }).click()
  }
  await page.getByLabel('Report title').fill('First tab')
  await expect
    .poll(() =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem('meanstat-report-settings') ?? '{}').title,
      ),
    )
    .toBe('First tab')
  await other.getByLabel('Report title').fill('Recovery title')
  await expect(other.locator('.status-storage-warning')).toBeVisible()
  expect(
    await other.evaluate(
      () => JSON.parse(localStorage.getItem('meanstat-report-settings') ?? '{}').title,
    ),
  ).toBe('First tab')
  await other.getByRole('dialog', { name: 'Report builder' }).getByLabel('Close dialog').click()
  other.once('dialog', (dialog) => void dialog.accept())
  await other.getByRole('link', { name: 'MeanStat home' }).click()
  await other.getByRole('button', { name: 'Local backup' }).click()
  const panel = other.locator('.local-backup-panel')
  const [download] = await Promise.all([
    other.waitForEvent('download'),
    panel.getByRole('button', { name: 'Download unencrypted recovery backup (.json)' }).click(),
  ])
  const chunks: Buffer[] = []
  for await (const chunk of await download.createReadStream()) chunks.push(Buffer.from(chunk))
  const payload = JSON.parse(JSON.parse(Buffer.concat(chunks).toString()).payload)
  expect(JSON.parse(payload.storage['meanstat-report-settings']).title).toBe('Recovery title')
})

test('reloads saved dashboard slicer, what-if and field parameter blocks', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Browse datasets/ }).click()
  await page.getByRole('button', { name: 'Load dataset' }).click()
  await page.locator('.nav-item').filter({ hasText: 'Dashboard' }).click()
  const toolbar = page.locator('.dashboard-powerbi-toolbar')
  await toolbar.getByRole('button', { name: 'Slicer' }).click()
  await toolbar.getByRole('button', { name: 'What-If' }).click()
  await toolbar.getByRole('button', { name: 'Field parameter' }).click()
  await expect
    .poll(() =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem('meanstat-dashboard-blocks') ?? '[]').length,
      ),
    )
    .toBe(3)
  await page.reload()
  await page.getByRole('button', { name: /^Continue / }).click()
  await page.locator('.nav-item').filter({ hasText: 'Dashboard' }).click()
  await expect(page.locator('.dashboard-block-slicer')).toHaveCount(1)
  await expect(page.locator('.dashboard-block-whatIf')).toHaveCount(1)
  await expect(page.locator('.dashboard-block-fieldParameter')).toHaveCount(1)
})

test('exports and imports a macro recording when safe saving is unavailable', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  const openMacros = async () => {
    await page.keyboard.press('Control+k')
    await page.locator('.command-palette-search input').fill('Macros')
    await page
      .locator('.command-palette-results')
      .getByRole('option', { name: /Macros/ })
      .click()
  }
  await openMacros()
  await page.getByRole('textbox', { name: 'Macro name' }).fill('Recover this recording')
  await page.getByRole('button', { name: 'Start recording' }).click()
  await page.getByRole('button', { name: 'Close dialog' }).click()
  await page.getByRole('button', { name: 'Insert row' }).click()
  await expect(page.locator('.statusbar')).toContainText('Workbook saved locally')
  await openMacros()
  await expect(page.getByRole('button', { name: /Stop and save \(1\)/ })).toBeVisible()
  await page.evaluate(async () => {
    const { waitForAutosave } = await import('/src/utils/projects.ts')
    await waitForAutosave()
  })
  expect(
    await page.evaluate(async () => {
      const { storageFailures } = await import('/src/utils/localStorageStatus.ts')
      const { hasPendingLocalWrites } = await import('/src/utils/coordinatedLocalStorage.ts')
      return { failures: Object.keys(storageFailures()), pending: hasPendingLocalWrites() }
    }),
  ).toEqual({ failures: [], pending: false })
  expect(
    await page.evaluate(() => {
      const event = new Event('beforeunload', { cancelable: true })
      window.dispatchEvent(event)
      return event.defaultPrevented
    }),
  ).toBe(true)
  await page.evaluate(() => {
    const state = window as unknown as { savedMacroLocks: LockManager }
    state.savedMacroLocks = navigator.locks
    Object.defineProperty(navigator, 'locks', { configurable: true, value: undefined })
  })
  await page.getByRole('button', { name: /Stop and save/ }).click()
  await expect(page.locator('.status-storage-warning')).toBeVisible()
  await expect(page.getByRole('button', { name: /Stop and save \(1\)/ })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('meanstat-macros'))).toBeNull()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export recording (unencrypted)' }).click(),
  ])
  const chunks: Buffer[] = []
  for await (const chunk of await download.createReadStream()) chunks.push(Buffer.from(chunk))
  const exported = Buffer.concat(chunks)
  expect(exported.toString()).toContain('Recover this recording')
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'locks', {
      configurable: true,
      value: (window as unknown as { savedMacroLocks: LockManager }).savedMacroLocks,
    }),
  )
  await page.getByLabel('Import macro').setInputFiles({
    name: 'macro.json',
    mimeType: 'application/json',
    buffer: exported,
  })
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('meanstat-macros')))
    .toContain('Recover this recording')
})

test('merges macro additions from different tabs', async ({ page, context }) => {
  await page.goto('/')
  const other = await context.newPage()
  await other.goto('/')
  await Promise.all(
    [page, other].map((tab, index) =>
      tab.evaluate(async (id) => {
        const { addMacro } = await import('/src/utils/macros.ts')
        await addMacro({ id, name: id, createdAt: '2026-01-01', actions: [{ type: 'add-row' }] })
      }, `macro-${index}`),
    ),
  )
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('meanstat-macros') ?? '[]'),
  )
  expect(saved.map((macro: { id: string }) => macro.id).sort()).toEqual(['macro-0', 'macro-1'])
})

test('serializes portfolio read-modify-write transfers from separate tabs', async ({
  page,
  context,
}) => {
  await page.goto('/')
  const other = await context.newPage()
  await other.goto('/')
  await holdPortfolioLock(page)
  const transfer = (tab: Page, title: string) =>
    tab.evaluate(async (ideaTitle) => {
      const { updatePortfolioStorage } = await import('/src/innovation/portfolioStorage.ts')
      await updatePortfolioStorage((previous) => {
        const saved = JSON.parse(previous ?? '{"ideas":[]}')
        saved.ideas.push({ title: ideaTitle })
        return { next: JSON.stringify(saved), result: undefined }
      })
    }, title)
  const first = transfer(page, 'First transfer')
  const second = transfer(other, 'Second transfer')
  await releasePortfolioLock(page)
  await Promise.all([first, second])
  const saved = await page.evaluate(() => localStorage.getItem('meanstat-innovation-portfolio-v1'))
  expect(saved).toContain('First transfer')
  expect(saved).toContain('Second transfer')
})

test('complete backup waits for a pending portfolio save', async ({ page }) => {
  await openPortfolio(page)
  await holdPortfolioLock(page)
  await page.getByRole('textbox', { name: 'Title' }).fill('Pending portfolio idea')
  await page.getByRole('button', { name: /Add to portfolio/ }).click()
  await expect(page.locator('.innovation-portfolio-list')).toContainText('Pending portfolio idea')
  expect(
    await page.evaluate(() => {
      const event = new Event('beforeunload', { cancelable: true })
      window.dispatchEvent(event)
      return event.defaultPrevented
    }),
  ).toBe(true)
  await page.getByRole('button', { name: /Close innovation portfolio/i }).click()
  page.once('dialog', (dialog) => void dialog.accept())
  await page.getByRole('link', { name: 'MeanStat home' }).click()
  await page.getByRole('button', { name: 'Local backup' }).click()
  const button = page.getByRole('button', { name: 'Download complete backup (.json)' })
  const download = page.waitForEvent('download')
  await button.click()
  await expect(button).toBeDisabled()
  await releasePortfolioLock(page)
  const chunks: Buffer[] = []
  for await (const chunk of await (await download).createReadStream())
    chunks.push(Buffer.from(chunk))
  expect(Buffer.concat(chunks).toString()).toContain('Pending portfolio idea')
})

test('Stickyboard transfer waits for an in-flight portfolio edit', async ({ page }) => {
  await openPortfolio(page)
  await holdPortfolioLock(page)
  await page.getByRole('textbox', { name: 'Title' }).fill('Pending portfolio edit')
  await page.getByRole('button', { name: /Add to portfolio/ }).click()
  await expect(page.locator('.innovation-portfolio-list')).toContainText('Pending portfolio edit')
  await page.getByRole('button', { name: /Close innovation portfolio/i }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Stickyboard', { exact: true }).click()
  await page.getByRole('textbox', { name: 'Sticky text' }).fill('Pending Stickyboard transfer')
  await page.getByRole('button', { name: /Add sticky/ }).click()
  await page.getByRole('button', { name: 'Promote', exact: true }).click()
  await expect(page.getByText('Idea saved to the local innovation portfolio.')).toHaveCount(0)
  await releasePortfolioLock(page)
  await expect(page.getByRole('status')).toContainText('Idea saved')
  const saved = await page.evaluate(() => localStorage.getItem('meanstat-innovation-portfolio-v1'))
  expect(saved).toContain('Pending portfolio edit')
  expect(saved).toContain('Pending Stickyboard transfer')
  await page.getByRole('button', { name: 'Close Stickyboard' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Innovation portfolio', { exact: true }).click()
  await expect(page.locator('.innovation-portfolio-list')).toContainText('Pending portfolio edit')
  await expect(page.locator('.innovation-portfolio-list')).toContainText(
    'Pending Stickyboard transfer',
  )
})

test('rejects stale portfolio saves even without a storage event', async ({ page }) => {
  await openPortfolio(page)
  await page.evaluate(() =>
    localStorage.setItem(
      'meanstat-innovation-portfolio-v1',
      JSON.stringify({ ideas: [{ id: 'existing', title: 'Newer saved idea' }] }),
    ),
  )
  await page.getByRole('textbox', { name: 'Title' }).fill('Stale tab idea')
  await page.getByRole('button', { name: /Add to portfolio/ }).click()
  await expect(page.getByRole('alert')).toContainText('has not overwritten')
  const saved = await page.evaluate(() => localStorage.getItem('meanstat-innovation-portfolio-v1'))
  expect(saved).toContain('Newer saved idea')
  expect(saved).not.toContain('Stale tab idea')
  await expect(
    page.getByRole('button', { name: 'Export this tab’s portfolio (.json)' }),
  ).toBeVisible()
})

test('fails closed with an export option when portfolio locking is unavailable', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'locks', { configurable: true, value: undefined })
  })
  await openPortfolio(page)
  await page.getByRole('textbox', { name: 'Title' }).fill('Locally unsaved idea')
  await page.getByRole('button', { name: /Add to portfolio/ }).click()
  await expect(page.getByRole('alert')).toContainText('cannot safely coordinate portfolio writes')
  expect(
    await page.evaluate(() => localStorage.getItem('meanstat-innovation-portfolio-v1')),
  ).toBeNull()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export this tab’s portfolio (.json)' }).click(),
  ])
  const chunks: Buffer[] = []
  for await (const chunk of await download.createReadStream()) chunks.push(Buffer.from(chunk))
  expect(Buffer.concat(chunks).toString()).toContain('Locally unsaved idea')
})

test('does not export an incomplete complete backup after a portfolio conflict', async ({
  page,
}) => {
  await openPortfolio(page)
  await page.evaluate(() =>
    localStorage.setItem('meanstat-innovation-portfolio-v1', JSON.stringify({ ideas: [] })),
  )
  await page.getByRole('textbox', { name: 'Title' }).fill('Unsaved idea')
  await page.getByRole('button', { name: /Add to portfolio/ }).click()
  await expect(page.getByRole('alert')).toContainText('has not overwritten')
  await page.getByRole('button', { name: /Close innovation portfolio/i }).click()
  page.once('dialog', (dialog) => void dialog.accept())
  await page.getByRole('link', { name: 'MeanStat home' }).click()
  await page.getByRole('button', { name: 'Local backup' }).click()
  const panel = page.locator('.local-backup-panel')
  await panel.getByRole('button', { name: 'Download complete backup (.json)' }).click()
  await expect(panel.getByRole('alert').last()).toContainText('Resolve the local storage errors')
})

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

test('requests persistent storage only on user action and explains its limits', async ({
  page,
}) => {
  await page.addInitScript(() => {
    let persistent = false
    ;(window as unknown as { persistenceRequests: number }).persistenceRequests = 0
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: {
        persisted: async () => persistent,
        persist: async () => {
          ;(window as unknown as { persistenceRequests: number }).persistenceRequests++
          persistent = true
          return true
        },
      },
    })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Local backup' }).click()
  const protection = page.getByRole('region', { name: 'Browser storage protection' })
  await expect(protection.getByRole('status')).toContainText('Persistent storage is not enabled')
  await expect(protection).toContainText('does not prevent manual clearing')
  await expect(protection).toContainText('Keep a separate complete backup')
  expect(
    await page.evaluate(
      () => (window as unknown as { persistenceRequests: number }).persistenceRequests,
    ),
  ).toBe(0)
  await protection.getByRole('button', { name: 'Request persistent storage' }).click()
  await expect(protection.getByRole('status')).toContainText('Persistent storage is enabled')
  await expect(protection.getByRole('button', { name: 'Request persistent storage' })).toHaveCount(
    0,
  )
  expect(
    await page.evaluate(
      () => (window as unknown as { persistenceRequests: number }).persistenceRequests,
    ),
  ).toBe(1)
})

test('shows already-enabled persistent storage without requesting it', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: {
        persisted: async () => true,
        persist: async () => {
          throw new Error('Unexpected request')
        },
      },
    })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Local backup' }).click()
  const protection = page.getByRole('region', { name: 'Browser storage protection' })
  await expect(protection.getByRole('status')).toContainText('Persistent storage is enabled')
  await expect(protection.getByRole('button', { name: 'Request persistent storage' })).toHaveCount(
    0,
  )
})

test('reports when persistent storage is not granted or the request fails', async ({ page }) => {
  await page.addInitScript(() => {
    let attempts = 0
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: {
        persisted: async () => false,
        persist: async () => {
          attempts++
          if (attempts === 1) return false
          throw new Error('Storage unavailable')
        },
      },
    })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Local backup' }).click()
  const protection = page.getByRole('region', { name: 'Browser storage protection' })
  const request = protection.getByRole('button', { name: 'Request persistent storage' })
  await request.click()
  await expect(protection.getByRole('status')).toContainText('Persistent storage is not enabled')
  await request.click()
  await expect(protection.getByRole('status')).toContainText('Protection is unknown')
  await expect(request).toBeEnabled()
})

test('reports when persistent storage is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'storage', { configurable: true, value: undefined })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Local backup' }).click()
  const protection = page.getByRole('region', { name: 'Browser storage protection' })
  await expect(protection.getByRole('status')).toContainText('protection is unknown')
  await expect(protection.getByRole('button', { name: 'Request persistent storage' })).toHaveCount(
    0,
  )
})

test('reports when checking persistent storage fails', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: {
        persisted: async () => {
          throw new Error('Storage unavailable')
        },
        persist: async () => false,
      },
    })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Local backup' }).click()
  const protection = page.getByRole('region', { name: 'Browser storage protection' })
  await expect(protection.getByRole('status')).toContainText('Protection is unknown')
  await expect(protection.getByRole('button', { name: 'Request persistent storage' })).toBeEnabled()
})

test('shows actual browser persistent storage status', async ({ page }) => {
  await page.goto('/')
  const actual = await page.evaluate(async () => {
    if (!navigator.storage || typeof navigator.storage.persisted !== 'function')
      return 'unsupported'
    try {
      return (await navigator.storage.persisted()) ? 'persistent' : 'best-effort'
    } catch {
      return 'error'
    }
  })
  await page.getByRole('button', { name: 'Local backup' }).click()
  const status = page
    .getByRole('region', { name: 'Browser storage protection' })
    .getByRole('status')
  const expected = {
    persistent: 'Persistent storage is enabled',
    'best-effort': 'Persistent storage is not enabled',
    unsupported: 'This browser cannot report',
    error: 'Could not check or request',
  }
  await expect(status).toContainText(expected[actual])
})

test('persistent storage guidance passes scoped accessibility checks', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: { persisted: async () => false, persist: async () => true },
    })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Local backup' }).click()
  await expect(page.getByRole('button', { name: 'Request persistent storage' })).toBeVisible()
  const results = await new AxeBuilder({ page })
    .include('[aria-labelledby="local-persistence-title"]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(results.violations).toEqual([])
})

test('encrypts and restores a complete backup locally without accepting a wrong password', async ({
  page,
}) => {
  const password = 'a strong backup password'
  await page.goto('/')
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await setWorkbook(page, 'Confidential workbook value')
  await page.evaluate(() => localStorage.setItem('meanstat-sensitive-test', 'Confidential idea'))
  await page.getByRole('link', { name: 'MeanStat home' }).click()
  await page.getByRole('button', { name: 'Local backup' }).click()
  const panel = page.locator('.local-backup-panel')
  await panel.getByLabel('Encryption password (at least 12 characters)').fill(password)
  await panel.getByLabel('Confirm encryption password').fill('mismatched password')
  await panel.getByRole('button', { name: 'Download encrypted complete backup (.json)' }).click()
  await expect(panel.getByRole('alert')).toContainText('passwords do not match')
  await panel.getByLabel('Confirm encryption password').fill(password)
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    panel.getByRole('button', { name: 'Download encrypted complete backup (.json)' }).click(),
  ])
  expect(download.suggestedFilename()).toContain('meanstat-encrypted-backup-')
  const stream = await download.createReadStream()
  const chunks: Buffer[] = []
  for await (const chunk of stream) chunks.push(Buffer.from(chunk))
  const backup = Buffer.concat(chunks)
  expect(backup.toString()).not.toContain('Confidential workbook value')
  expect(backup.toString()).not.toContain('Confidential idea')
  expect(backup.toString()).not.toContain(password)
  const envelope = JSON.parse(backup.toString()) as {
    backup: { salt: string; iv: string; ciphertext: string; iterations: number }
  }
  const encrypted = Buffer.from(envelope.backup.ciphertext, 'base64')
  const key = pbkdf2Sync(
    password,
    Buffer.from(envelope.backup.salt, 'base64'),
    envelope.backup.iterations,
    32,
    'sha256',
  )
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(envelope.backup.iv, 'base64'))
  decipher.setAuthTag(encrypted.subarray(encrypted.length - 16))
  const plaintext = Buffer.concat([
    decipher.update(encrypted.subarray(0, encrypted.length - 16)),
    decipher.final(),
  ]).toString('utf8')
  expect(JSON.parse(plaintext)).toContain('Confidential workbook value')
  await expect(panel.getByLabel('Encryption password (at least 12 characters)')).toBeEmpty()
  await expect(panel.getByLabel('Confirm encryption password')).toBeEmpty()

  await page.getByRole('button', { name: 'Close local backup' }).click()
  await page.getByRole('button', { name: /Continue/ }).click()
  await setWorkbook(page, 'Current workbook value')
  await page.evaluate(() => localStorage.setItem('meanstat-sensitive-test', 'Current idea'))
  await page.getByRole('link', { name: 'MeanStat home' }).click()
  await page.getByRole('button', { name: 'Local backup' }).click()
  await selectBackup(page, backup)
  await panel.getByLabel('Backup password', { exact: true }).fill('incorrect password')
  await panel.getByRole('button', { name: 'Unlock backup' }).click()
  await expect(panel.getByRole('alert')).toContainText(
    'password is incorrect or the backup is damaged',
  )
  await expect(panel.getByRole('button', { name: 'Restore complete local backup' })).toBeDisabled()
  expect(await savedCell(page)).toBe('Current workbook value')
  expect(await page.evaluate(() => localStorage.getItem('meanstat-sensitive-test'))).toBe(
    'Current idea',
  )

  await panel.getByLabel('Backup password', { exact: true }).fill(password)
  await panel.getByRole('button', { name: 'Unlock backup' }).click()
  await expect(panel.getByText(/1 worksheets/)).toBeVisible()
  page.once('dialog', (dialog) => void dialog.accept())
  await Promise.all([
    page.waitForEvent('load'),
    panel.getByRole('button', { name: 'Restore complete local backup' }).click(),
  ])
  await expect.poll(() => savedCell(page)).toBe('Confidential workbook value')
  expect(await page.evaluate(() => localStorage.getItem('meanstat-sensitive-test'))).toBe(
    'Confidential idea',
  )
})

test('complete backup encryption controls pass scoped accessibility checks', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Local backup' }).click()
  await expect(page.getByLabel('Encryption password (at least 12 characters)')).toBeVisible()
  const results = await new AxeBuilder({ page })
    .include('.local-backup-panel')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(results.violations).toEqual([])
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

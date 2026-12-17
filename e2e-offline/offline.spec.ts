import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'

test('saves portfolio, Stickyboard, Studio, quality and flowchart work offline', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await expect(page.getByRole('status', { name: 'Offline availability' })).toHaveText(
    'Offline ready',
    { timeout: 150_000 },
  )
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: 'Create a workbook' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Innovation portfolio', { exact: true }).click()
  await page.getByRole('textbox', { name: 'Title' }).fill('Offline portfolio idea')
  await page.getByRole('button', { name: /Add to portfolio/ }).click()
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('meanstat-innovation-portfolio-v1')))
    .toContain('Offline portfolio idea')
  await page.getByRole('button', { name: /Close innovation portfolio/i }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Stickyboard', { exact: true }).click()
  await page.getByRole('textbox', { name: 'Sticky text' }).fill('Offline Stickyboard idea')
  await page.getByRole('button', { name: /Add sticky/ }).click()
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('meanstat-stickyboards-v1')))
    .toContain('Offline Stickyboard idea')
  await page.getByRole('button', { name: 'Promote', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Idea saved')
  const saved = await page.evaluate(() => localStorage.getItem('meanstat-innovation-portfolio-v1'))
  expect(saved).toContain('Offline portfolio idea')
  expect(saved).toContain('Offline Stickyboard idea')
  await page.getByRole('button', { name: 'Close Stickyboard' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Innovation Studio', { exact: true }).click()
  await page
    .getByRole('navigation', { name: 'Innovation workflow' })
    .getByRole('button', { name: /^Experiment/ })
    .click()
  await page.getByRole('textbox', { name: 'Idea to test' }).fill('Offline Studio idea')
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('meanstat-innovation-workbench-v1')))
    .toContain('Offline Studio idea')
  await page.getByRole('button', { name: 'Close Innovation Studio' }).click()
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('Quality toolkit')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Quality toolkit/ })
    .click()
  await page.getByRole('textbox', { name: 'Decisions and notes' }).fill('Offline quality note')
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('meanstat-quality-workspace')))
    .toContain('Offline quality note')
  await page.getByRole('button', { name: 'Close dialog' }).click()
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('Flowchart')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Flowchart/ })
    .click()
  await page.getByRole('textbox', { name: 'Diagram name' }).fill('Offline diagram')
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('meanstat-flowcharts-v2')))
    .toContain('Offline diagram')
  await page.getByRole('button', { name: 'Close diagram' }).click()
  await page.reload()
  await page.getByRole('button', { name: /^(Create a workbook|Continue )/ }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Innovation portfolio', { exact: true }).click()
  await expect(page.locator('.innovation-portfolio-list')).toContainText('Offline portfolio idea')
  await expect(page.locator('.innovation-portfolio-list')).toContainText('Offline Stickyboard idea')
  await page.getByRole('button', { name: /Close innovation portfolio/i }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Stickyboard', { exact: true }).click()
  await expect(page.getByText('Offline Stickyboard idea')).toBeVisible()
  await page.getByRole('button', { name: 'Close Stickyboard' }).click()
  await page.getByRole('button', { name: 'Creative solutions' }).click()
  await page.getByText('Innovation Studio', { exact: true }).click()
  await page
    .getByRole('navigation', { name: 'Innovation workflow' })
    .getByRole('button', { name: /^Experiment/ })
    .click()
  await expect(page.getByRole('textbox', { name: 'Idea to test' })).toHaveValue(
    'Offline Studio idea',
  )
  await page.getByRole('button', { name: 'Close Innovation Studio' }).click()
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('Quality toolkit')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Quality toolkit/ })
    .click()
  await expect(page.getByRole('textbox', { name: 'Decisions and notes' })).toHaveValue(
    'Offline quality note',
  )
  await page.getByRole('button', { name: 'Close dialog' }).click()
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('Flowchart')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Flowchart/ })
    .click()
  await expect(page.getByRole('textbox', { name: 'Diagram name' })).toHaveValue('Offline diagram')
})

test('exports and restores encrypted complete backups offline', async ({ page, context }) => {
  await page.goto('/')
  await expect(page.getByRole('status', { name: 'Offline availability' })).toHaveText(
    'Offline ready',
    { timeout: 150_000 },
  )
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: 'Local backup' }).click()
  const panel = page.locator('.local-backup-panel')
  const password = 'offline backup password'
  await panel.getByLabel('Encryption password (at least 12 characters)').fill(password)
  await panel.getByLabel('Confirm encryption password').fill(password)
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    panel.getByRole('button', { name: 'Download encrypted complete backup (.json)' }).click(),
  ])
  const chunks: Buffer[] = []
  for await (const chunk of await download.createReadStream()) chunks.push(Buffer.from(chunk))
  await panel.getByLabel('Choose complete backup file').setInputFiles({
    name: 'encrypted.json',
    mimeType: 'application/json',
    buffer: Buffer.concat(chunks),
  })
  await panel.getByLabel('Backup password', { exact: true }).fill(password)
  await panel.getByRole('button', { name: 'Unlock backup' }).click()
  await expect(panel.getByText(/1 worksheets/)).toBeVisible()
  page.once('dialog', (dialog) => void dialog.accept())
  await Promise.all([
    page.waitForEvent('load'),
    panel.getByRole('button', { name: 'Restore complete local backup' }).click(),
  ])
  await expect(page.getByRole('button', { name: 'Local backup' })).toBeVisible()
})

test('works offline after its first visit without pre-opening features', async ({
  page,
  context,
}, testInfo) => {
  await page.goto('/')
  await expect(page.getByRole('status', { name: 'Offline availability' })).toHaveText(
    'Offline ready',
    { timeout: 150_000 },
  )
  const statusControl = page.locator('.offline-status summary')
  await statusControl.focus()
  await page.keyboard.press('Enter')
  await expect(
    page.getByText('The app and its local resources are available offline on this device.'),
  ).toBeVisible()
  const accessibility = await new AxeBuilder({ page })
    .include('.offline-status')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(accessibility.violations).toEqual([])
  await page.keyboard.press('Enter')
  const cached = await page.evaluate(async () => {
    const name = (await caches.keys()).find((key) => key.startsWith('meanstat-shell-v3-'))
    if (!name) throw new Error('Offline cache was not created.')
    return (await (await caches.open(name)).keys()).map((request) => new URL(request.url).pathname)
  })
  expect(cached.some((path) => path.includes('stats.worker-'))).toBe(true)
  expect(cached.some((path) => path.includes('plotly.min-'))).toBe(true)
  const illustrations: { image: string }[] = JSON.parse(
    await readFile('src\\innovation\\innovationIllustrations.json', 'utf8'),
  )
  const cachedPaths = new Set(cached.map(decodeURIComponent))
  for (const illustration of illustrations) expect(cachedPaths.has(illustration.image)).toBe(true)

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('button', { name: /Browse datasets/ })).toBeVisible()
  await page.getByRole('button', { name: /Browse datasets/ }).click()
  await page.getByRole('button', { name: 'Load dataset' }).click()
  await expect(page.locator('.statusbar')).toContainText('Workbook saved locally')
  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('One-sample t')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /One-sample t/ })
    .click()
  await page.getByRole('button', { name: 'Run test' }).click()
  await expect(page.getByRole('region', { name: 'T-test result' })).toBeVisible()

  await page.keyboard.press('Control+k')
  await page.locator('.command-palette-search input').fill('Create graph')
  await page
    .locator('.command-palette-results')
    .getByRole('option', { name: /Create graph/ })
    .click()
  await page.getByRole('button', { name: 'Create graph', exact: true }).click()
  await expect(page.locator('.general-graph .main-svg').first()).toBeVisible({ timeout: 30_000 })
  await expect(page.getByText('The chart could not be loaded.')).toHaveCount(0)

  await page.locator('.session-panel').getByRole('button', { name: 'Report', exact: true }).click()
  const report = page.getByRole('dialog', { name: 'Report builder' })
  const pdfPromise = page.waitForEvent('download')
  await report.getByRole('button', { name: 'PDF', exact: true }).click()
  expect((await pdfPromise).suggestedFilename()).toMatch(/\.pdf$/)
  const docxPromise = page.waitForEvent('download')
  await report.getByRole('button', { name: 'DOCX', exact: true }).click()
  expect((await docxPromise).suggestedFilename()).toMatch(/\.docx$/)
  await report.getByRole('button', { name: 'Close dialog' }).click()

  const image = await page.evaluate(async () => {
    const response = await fetch(
      '/innovation-illustrations/A_B/EAccurately_applying_insecticide.gif',
    )
    return { status: response.status, size: (await response.arrayBuffer()).byteLength }
  })
  expect(image.status).toBe(200)
  expect(image.size).toBeGreaterThan(0)

  await page.goto('/privacy.html')
  await expect(page.getByRole('heading', { name: 'Local processing and storage' })).toBeVisible()
  await page.goto('/guides/index.html')
  await expect(
    page.getByRole('heading', { name: 'Practical guides for better decisions' }),
  ).toBeVisible()
  await expect
    .poll(() =>
      page
        .getByAltText(
          'Illustration of process control, quality improvement and innovation workflows',
        )
        .evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBeGreaterThan(0)
  for (const [path, title] of [
    ['/guides/hypothesis-testing.html', 'Choose and interpret a hypothesis test'],
    ['/guides/control-charts.html', 'Understand control charts and process variation'],
    ['/guides/dmaic-root-cause.html', 'Use DMAIC and root-cause analysis'],
    ['/guides/local-stickyboard.html', 'Organize ideas on a local Stickyboard'],
  ]) {
    await page.goto(path)
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
  }
  await page.goto('/')
  await page.getByRole('button', { name: /^Continue / }).click()
  await expect(page.locator('.cell-input').first()).not.toHaveValue('')

  // Firefox's offline emulation does not reliably block service-worker fetches.
  // A separate server-disconnection test below checks missing-resource recovery.
  if (testInfo.project.name === 'firefox') return
  await page.evaluate(async () => {
    const name = (await caches.keys()).find((key) => key.startsWith('meanstat-shell-v3-'))
    if (!name) throw new Error('Offline cache was not created.')
    await (
      await caches.open(name)
    ).delete('/innovation-illustrations/A_B/EAccurately_applying_insecticide.gif')
    window.dispatchEvent(new Event('offline'))
  })
  await expect(page.getByRole('status', { name: 'Offline availability' })).toHaveText(
    'Offline unavailable',
    { timeout: 30_000 },
  )
  await context.setOffline(false)
  await expect(page.getByRole('status', { name: 'Offline availability' })).toHaveText(
    'Offline ready',
    { timeout: 60_000 },
  )
  await context.setOffline(true)
  expect(
    await page.evaluate(async () => {
      const response = await fetch(
        '/innovation-illustrations/A_B/EAccurately_applying_insecticide.gif',
      )
      return response.ok
    }),
  ).toBe(true)
})

test('works when the app server is unreachable and repairs missing offline files', async ({
  page,
}) => {
  const root = resolve('dist')
  let reachable = true
  const types: Record<string, string> = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.jpg': 'image/jpeg',
    '.webmanifest': 'application/manifest+json',
  }
  const server = createServer(async (request, response) => {
    if (!reachable) {
      response.writeHead(503).end('Unavailable')
      return
    }
    try {
      const path = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname)
      const file = resolve(root, `.${path === '/' ? '/index.html' : path}`)
      if (!file.startsWith(`${root}${sep}`)) {
        response.writeHead(403).end()
        return
      }
      const contents = await readFile(file)
      response.writeHead(200, {
        'Content-Type': types[extname(file)] ?? 'application/octet-stream',
        'Cache-Control': 'no-store',
      })
      response.end(contents)
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise<void>((resolveServer) => server.listen(0, '127.0.0.1', resolveServer))
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Test server did not start.')
  const origin = `http://127.0.0.1:${address.port}`

  try {
    await page.goto(origin)
    await expect(page.getByRole('status', { name: 'Offline availability' })).toHaveText(
      'Offline ready',
      { timeout: 150_000 },
    )
    reachable = false
    await page.reload()
    await page.getByRole('button', { name: /Browse datasets/ }).click()
    await page.getByRole('button', { name: 'Load dataset' }).click()
    await expect(page.locator('.statusbar')).toContainText('Workbook saved locally')
    await page.keyboard.press('Control+k')
    await page.locator('.command-palette-search input').fill('One-sample t')
    await page
      .locator('.command-palette-results')
      .getByRole('option', { name: /One-sample t/ })
      .click()
    await page.getByRole('button', { name: 'Run test' }).click()
    await expect(page.getByRole('region', { name: 'T-test result' })).toBeVisible()

    await page.evaluate(async () => {
      const name = (await caches.keys()).find((key) => key.startsWith('meanstat-shell-v3-'))
      if (!name) throw new Error('Offline cache was not created.')
      await (
        await caches.open(name)
      ).delete('/innovation-illustrations/A_B/EAccurately_applying_insecticide.gif')
      window.dispatchEvent(new Event('offline'))
    })
    await expect(page.getByRole('status', { name: 'Offline availability' })).toHaveText(
      'Offline unavailable',
      { timeout: 30_000 },
    )
    reachable = true
    await page.evaluate(() => window.dispatchEvent(new Event('online')))
    await expect(page.getByRole('status', { name: 'Offline availability' })).toHaveText(
      'Offline ready',
      { timeout: 60_000 },
    )
  } finally {
    await new Promise<void>((resolveServer, reject) =>
      server.close((error) => (error ? reject(error) : resolveServer())),
    )
  }
})

test('preserves the old version on failure and activates a complete update safely', async ({
  page,
  context,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'The update lifecycle is browser-specific.')
  const root = resolve('dist')
  let version: 'initial' | 'failed' | 'next' = 'initial'
  const types: Record<string, string> = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.jpg': 'image/jpeg',
    '.webmanifest': 'application/manifest+json',
  }
  const server = createServer(async (request, response) => {
    try {
      const path = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname)
      if (version === 'failed' && path === '/meanstat-icon-192.png') {
        response.writeHead(503).end('Unavailable')
        return
      }
      const file = resolve(root, `.${path === '/' ? '/index.html' : path}`)
      if (!file.startsWith(`${root}${sep}`)) {
        response.writeHead(403).end()
        return
      }
      let contents = await readFile(file)
      if (version !== 'initial' && path === '/sw.js') {
        contents = Buffer.from(
          contents
            .toString('utf8')
            .replace(/meanstat-shell-v3-[0-9a-f]+/, `meanstat-shell-v3-${version}-update`),
        )
      }
      response.writeHead(200, {
        'Content-Type': types[extname(file)] ?? 'application/octet-stream',
        'Cache-Control': 'no-store',
      })
      response.end(contents)
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise<void>((resolveServer) => server.listen(0, '127.0.0.1', resolveServer))
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Test server did not start.')
  const origin = `http://127.0.0.1:${address.port}`

  try {
    await page.goto(`${origin}/privacy.html`)
    await page.evaluate(async () => {
      await caches.open('another-application-cache')
    })
    await page.goto(origin)
    await expect(page.getByRole('status', { name: 'Offline availability' })).toHaveText(
      'Offline ready',
      { timeout: 150_000 },
    )
    const previousCache = await page.evaluate(async () =>
      (await caches.keys()).find((name) => name.startsWith('meanstat-shell-v3-')),
    )
    if (!previousCache) throw new Error('Previous offline cache was not created.')
    expect(await page.evaluate(() => caches.has('another-application-cache'))).toBe(true)
    version = 'failed'
    const state = await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready
      const failed = new Promise<string>((resolveState, reject) => {
        const timer = window.setTimeout(() => reject(new Error('Update did not finish.')), 60_000)
        registration.addEventListener(
          'updatefound',
          () => {
            const worker = registration.installing
            worker?.addEventListener('statechange', () => {
              if (worker.state === 'redundant') {
                window.clearTimeout(timer)
                resolveState(worker.state)
              }
            })
          },
          { once: true },
        )
      })
      await registration.update()
      return failed
    })
    expect(state).toBe('redundant')
    await expect(page.getByRole('status', { name: 'Offline availability' })).toHaveText(
      'Offline unavailable',
    )
    await context.setOffline(true)
    await page.reload()
    await expect(page.getByRole('button', { name: /Browse datasets/ })).toBeVisible()
    expect(await page.evaluate(() => caches.has('another-application-cache'))).toBe(true)

    version = 'next'
    await context.setOffline(false)
    const installed = await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready
      const finished = new Promise<string>((resolveState, reject) => {
        const timer = window.setTimeout(() => reject(new Error('Update did not finish.')), 120_000)
        registration.addEventListener(
          'updatefound',
          () => {
            const worker = registration.installing
            worker?.addEventListener('statechange', () => {
              if (worker.state === 'installed' || worker.state === 'redundant') {
                window.clearTimeout(timer)
                resolveState(worker.state)
              }
            })
          },
          { once: true },
        )
      })
      await registration.update()
      return finished
    })
    expect(installed).toBe('installed')
    await expect(page.getByRole('status', { name: 'Offline availability' })).toHaveText(
      'Offline update ready',
    )
    expect(await page.evaluate(() => caches.has('meanstat-shell-v3-next-update'))).toBe(true)
    const nextPage = await context.newPage()
    await page.close()
    await nextPage.waitForTimeout(2000)
    await nextPage.goto(origin)
    await expect(nextPage.getByRole('status', { name: 'Offline availability' })).toHaveText(
      'Offline ready',
      { timeout: 30_000 },
    )
    expect(await nextPage.evaluate(() => caches.has('meanstat-shell-v3-next-update'))).toBe(true)
    expect(await nextPage.evaluate((name) => caches.has(name), previousCache)).toBe(false)
    expect(await nextPage.evaluate(() => caches.has('another-application-cache'))).toBe(true)
    await context.setOffline(true)
    await nextPage.reload()
    await expect(nextPage.getByRole('button', { name: /Browse datasets/ })).toBeVisible()
  } finally {
    await new Promise<void>((resolveServer, reject) =>
      server.close((error) => (error ? reject(error) : resolveServer())),
    )
  }
})

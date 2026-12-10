import { expect, test } from '@playwright/test'

test('exposes crawlable guides, privacy, robots and favicon without JavaScript', async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  const robots = await page.request.get('/robots.txt')
  expect(robots.ok()).toBeTruthy()
  expect(await robots.text()).toMatch(/User-agent: \*\s+Allow: \//i)

  await page.goto('/')
  const schema = await page.locator('script[type="application/ld+json"]').allTextContents()
  expect(
    schema.map((item) => JSON.parse(item)).some((item) => item['@type'] === 'SoftwareApplication'),
  ).toBe(true)
  const icon = await page.locator('link[rel="icon"]').first().getAttribute('href')
  expect(icon).toBeTruthy()
  expect((await page.request.get(icon!)).ok()).toBeTruthy()
  await expect(page.getByRole('link', { name: 'Data privacy' })).toBeVisible()

  for (const [url, title] of [
    ['/guides/local-statistical-analysis.html', 'Analyze data in a local worksheet'],
    ['/guides/process-capability.html', 'Understand process capability'],
    ['/guides/meanstat-and-spss.html', 'MeanStat and IBM SPSS Statistics'],
    ['/privacy.html', 'Local processing and storage'],
  ]) {
    const response = await page.goto(url)
    expect(response?.ok()).toBeTruthy()
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Open app' })).toBeVisible()
    expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toContain(
      'meanstat.com',
    )
  }
  const llms = await page.request.get('/llms.txt')
  expect(llms.ok()).toBeTruthy()
  expect(await llms.text()).toContain('MeanStat')
  await context.close()
})

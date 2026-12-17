import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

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
    ['/guides/index.html', 'Practical guides for better decisions'],
    ['/guides/hypothesis-testing.html', 'Choose and interpret a hypothesis test'],
    ['/guides/control-charts.html', 'Understand control charts and process variation'],
    ['/guides/dmaic-root-cause.html', 'Use DMAIC and root-cause analysis'],
    ['/guides/local-stickyboard.html', 'Organize ideas on a local Stickyboard'],
    ['/guides/local-statistical-analysis.html', 'Analyze data in a local worksheet'],
    ['/guides/process-capability.html', 'Understand process capability'],
    ['/guides/meanstat-and-spss.html', 'MeanStat and IBM SPSS Statistics'],
    ['/privacy.html', 'Local processing and storage'],
  ]) {
    const response = await page.goto(url)
    expect(response?.ok()).toBeTruthy()
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Open app' })).toBeVisible()
    const brand = page.locator('header .brand')
    await expect(brand).toHaveAttribute('href', '/')
    await expect(brand.locator('img')).toHaveAttribute('src', '/meanstat-icon.svg')
    await expect(brand.locator('strong')).toHaveText('MeanStat')
    await expect(brand.locator('small')).toHaveText('Statistical Analysis & Quality Tools')
    expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toContain(
      'meanstat.com',
    )
  }
  await page.goto('/privacy.html')
  await expect(
    page.getByRole('heading', { name: 'Project files and complete backups' }),
  ).toBeVisible()
  await expect(page.getByText(/not encrypted or password-protected/)).toBeVisible()
  const image = await page.request.get('/guides/images/meanstat-quality-innovation.webp')
  expect(image.ok()).toBeTruthy()
  expect(image.headers()['content-type']).toContain('image/webp')
  const llms = await page.request.get('/llms.txt')
  expect(llms.ok()).toBeTruthy()
  expect(await llms.text()).toContain('MeanStat')
  await context.close()
})

test('matches the app branding on every guide and privacy page', async ({ page }) => {
  async function brandStyle(selector: string) {
    return page.locator(selector).evaluate((brand) => {
      const mark = brand.querySelector('img')!
      const title = brand.querySelector('strong')!
      const accent = title.querySelector('span')!
      const subtitle = brand.querySelector('small')!
      const titleStyle = getComputedStyle(title)
      const subtitleStyle = getComputedStyle(subtitle)
      return {
        image: mark.getAttribute('src'),
        height: getComputedStyle(mark).height,
        family: titleStyle.fontFamily,
        size: titleStyle.fontSize,
        weight: titleStyle.fontWeight,
        color: titleStyle.color,
        accent: getComputedStyle(accent).color,
        subtitleFamily: subtitleStyle.fontFamily,
        subtitleSize: subtitleStyle.fontSize,
        subtitleColor: subtitleStyle.color,
      }
    })
  }
  await page.goto('/')
  const expected = await brandStyle('.home-brand')
  for (const path of [
    '/guides/index.html',
    '/guides/hypothesis-testing.html',
    '/guides/control-charts.html',
    '/guides/dmaic-root-cause.html',
    '/guides/local-stickyboard.html',
    '/guides/local-statistical-analysis.html',
    '/guides/process-capability.html',
    '/guides/meanstat-and-spss.html',
    '/privacy.html',
  ]) {
    await page.goto(path)
    expect(await brandStyle('header .brand'), path).toEqual(expected)
  }
})

test('links the learning center from the app and gives each new page distinct search metadata', async ({
  page,
}) => {
  await page.goto('/')
  const guides = page.getByRole('region', { name: 'Guides for your next question' })
  await expect(guides.getByRole('link', { name: /All guides/ })).toBeVisible()
  await guides.getByRole('link', { name: /All guides/ }).click()
  await expect(
    page.getByRole('heading', { name: 'Practical guides for better decisions' }),
  ).toBeVisible()
  const titles = new Set<string>()
  const descriptions = new Set<string>()
  for (const path of [
    '/guides/index.html',
    '/guides/hypothesis-testing.html',
    '/guides/control-charts.html',
    '/guides/dmaic-root-cause.html',
    '/guides/local-stickyboard.html',
  ]) {
    const response = await page.goto(path)
    expect(response?.status()).toBe(200)
    expect(response?.headers()['content-type']).toContain('text/html')
    const title = await page.title()
    const description = await page.locator('meta[name="description"]').getAttribute('content')
    expect(title.length).toBeGreaterThan(20)
    expect(description?.length).toBeGreaterThan(70)
    expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toBe(
      `https://www.meanstat.com${path}`,
    )
    expect(await page.locator('meta[property="og:url"]').getAttribute('content')).toBe(
      `https://www.meanstat.com${path}`,
    )
    expect(await page.locator('meta[property="og:image"]').getAttribute('content')).toMatch(
      /^https:\/\//,
    )
    expect(await page.locator('meta[name="twitter:card"]').getAttribute('content')).toBe(
      'summary_large_image',
    )
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.getByRole('link', { name: 'Open app', exact: true })).toBeVisible()
    expect(await page.locator('meta[name="robots"]').count()).toBe(0)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)
    if (path === '/guides/index.html' || path === '/guides/hypothesis-testing.html') {
      const accessibility = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()
      expect(accessibility.violations).toEqual([])
    }
    titles.add(title)
    descriptions.add(description!)
  }
  expect(titles.size).toBe(5)
  expect(descriptions.size).toBe(5)
})

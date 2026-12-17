import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { expect, it } from 'vitest'

it('builds a sitemap and canonical metadata for the configured deployment origin', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'meanstat-seo-test-'))
  const pages = [
    'guides/index.html',
    'guides/hypothesis-testing.html',
    'guides/control-charts.html',
    'guides/dmaic-root-cause.html',
    'guides/local-stickyboard.html',
    'guides/local-statistical-analysis.html',
    'guides/process-capability.html',
    'guides/meanstat-and-spss.html',
    'privacy.html',
  ]
  try {
    const dist = join(directory, 'dist')
    await mkdir(dist)
    await copyFile(resolve('index.html'), join(dist, 'index.html'))
    for (const file of [...pages, 'robots.txt', 'llms.txt']) {
      await mkdir(dirname(join(dist, file)), { recursive: true })
      await copyFile(resolve('public', file), join(dist, file))
    }
    execFileSync(process.execPath, [resolve('scripts', 'buildSeoFiles.mjs')], {
      cwd: directory,
      env: { ...process.env, MEANSTAT_SITE_URL: 'https://seo-test.example' },
    })
    const sitemap = await readFile(join(dist, 'sitemap.xml'), 'utf8')
    for (const file of pages)
      expect(sitemap).toContain(`<loc>https://seo-test.example/${file}</loc>`)
    expect(sitemap).toContain('<loc>https://seo-test.example/</loc>')
    expect(await readFile(join(dist, 'robots.txt'), 'utf8')).toContain(
      'Sitemap: https://seo-test.example/sitemap.xml',
    )
    expect(await readFile(join(dist, 'guides', 'hypothesis-testing.html'), 'utf8')).toContain(
      'href="https://seo-test.example/guides/hypothesis-testing.html"',
    )
    expect(await readFile(join(dist, 'guides', 'index.html'), 'utf8')).toContain(
      'content="https://seo-test.example/guides/images/meanstat-quality-innovation.webp"',
    )
    expect(await readFile(join(dist, 'index.html'), 'utf8')).toContain(
      'rel="canonical" href="https://seo-test.example/"',
    )
    expect(await readFile(join(dist, 'llms.txt'), 'utf8')).toContain(
      'https://seo-test.example/guides/index.html',
    )
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

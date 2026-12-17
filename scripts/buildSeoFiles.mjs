import { readFile, writeFile } from 'node:fs/promises'

const rawSiteUrl = process.env.MEANSTAT_SITE_URL ?? process.env.PUBLIC_SITE_URL
const distDir = 'dist'

if (!rawSiteUrl) {
  console.log('SEO build: no MEANSTAT_SITE_URL/PUBLIC_SITE_URL set; sitemap generation skipped.')
  process.exit(0)
}

let siteUrl
try {
  siteUrl = new URL(rawSiteUrl)
} catch {
  throw new Error('SEO build: MEANSTAT_SITE_URL/PUBLIC_SITE_URL must be an absolute URL.')
}

if (!['http:', 'https:'].includes(siteUrl.protocol)) {
  throw new Error('SEO build: sitemap URL must use HTTP or HTTPS.')
}

siteUrl.pathname = '/'
siteUrl.search = ''
siteUrl.hash = ''
const baseUrl = siteUrl.href.replace(/\/$/, '')
const pages = [
  '/',
  '/guides/index.html',
  '/guides/hypothesis-testing.html',
  '/guides/control-charts.html',
  '/guides/dmaic-root-cause.html',
  '/guides/local-stickyboard.html',
  '/guides/local-statistical-analysis.html',
  '/guides/process-capability.html',
  '/guides/meanstat-and-spss.html',
  '/privacy.html',
]

const sitemap =
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  pages.map((page) => `  <url><loc>${baseUrl}${page}</loc></url>\n`).join('') +
  `</urlset>\n`

await writeFile(`${distDir}/sitemap.xml`, sitemap, 'utf8')

const robotsPath = `${distDir}/robots.txt`
let robots = await readFile(robotsPath, 'utf8')
if (!/Sitemap:/i.test(robots)) robots = `${robots.trimEnd()}\n\nSitemap: ${baseUrl}/sitemap.xml\n`
await writeFile(robotsPath, robots, 'utf8')

const indexPath = `${distDir}/index.html`
let indexHtml = await readFile(indexPath, 'utf8')
indexHtml = indexHtml
  .replace(
    '<meta property="og:url" content="/" />',
    `<meta property="og:url" content="${baseUrl}/" />`,
  )
  .replaceAll('content="/meanstat-og.png"', `content="${baseUrl}/meanstat-og.png"`)
  .replace('</head>', `    <link rel="canonical" href="${baseUrl}/" />\n  </head>`)
const sitemapLink = `<link rel="sitemap" type="application/xml" href="${baseUrl}/sitemap.xml" />`
if (!indexHtml.includes('rel="sitemap"')) {
  indexHtml = indexHtml.replace('</head>', `    ${sitemapLink}\n  </head>`)
}
await writeFile(indexPath, indexHtml, 'utf8')

for (const page of pages.slice(1)) {
  const pagePath = `${distDir}${page}`
  const pageHtml = await readFile(pagePath, 'utf8')
  await writeFile(pagePath, pageHtml.replaceAll('https://www.meanstat.com', baseUrl), 'utf8')
}

const llmsPath = `${distDir}/llms.txt`
const llms = await readFile(llmsPath, 'utf8')
await writeFile(llmsPath, llms.replaceAll('https://www.meanstat.com', baseUrl), 'utf8')

console.log(`SEO build: generated sitemap for ${baseUrl}/`)

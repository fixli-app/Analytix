import { readdir, readFile, mkdir, copyFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const workspaceRoot = process.cwd()
const sourceRoot = path.join(
  workspaceRoot,
  '02 Innovation Material - to use for inspiration',
  '02 Innovation Material - to use for inspiration',
  'Illustrations',
)
const publicRoot = path.join(workspaceRoot, 'public', 'innovation-illustrations')
const outputFile = path.join(workspaceRoot, 'src', 'innovation', 'innovationIllustrations.json')

const principleRules = [
  ['Segmentation', /segment|modular|separate|partition|division|divided|piece|stage/i],
  ['Taking out', /remove|extract|isolate|eliminate|avoid|protect|separat/i],
  ['Preliminary action', /before|prelim|prepare|anticipat|predetect|pre-/i],
  ['The other way round', /reverse|invert|opposite|turn|instead|backward/i],
  ['Dynamics', /adjust|adaptive|variable|flex|movable|tilting|changing/i],
  ['Self-service', /automatic|self|feedback|regulat|control|sensor/i],
  [
    'Feedback',
    /feedback|monitor|signal|indicator|detect|sensor|microphone|phase offset|suppression/i,
  ],
  ['Parameter changes', /temperature|pressure|state|phase|concentration|material property/i],
  ['Local quality', /local|zone|partial|specific|region|surface/i],
  ['Asymmetry', /asymmetr|uneven|irregular|offset|one-sided/i],
  ['Merging', /combine|merge|joint|integrat|group|shared/i],
  ['Universality', /multi|combined|dual|universal|one .* for|both/i],
  ['Nesting', /nest|inside|through|telescop|concentric|insert/i],
  ['Anti-weight', /weight|buoyant|ballast|float|counterweight|aerodynamic/i],
  ['Preliminary anti-action', /preload|prestress|counter|compensat|prepar/i],
  ['Beforehand cushioning', /cushion|guard|safety|fuse|fallback|protect/i],
  ['Equipotentiality', /level|support|height|free|stationary/i],
  ['Spheroidality', /round|spher|curve|ball|curved|rotat/i],
  ['Partial or excessive action', /partial|excess|overspec|critical zone/i],
  ['Another dimension', /stack|two-level|multi-layer|curved|three-dimensional/i],
  ['Mechanical vibration', /vibrat|ultrasonic|oscillat|resonan/i],
  ['Periodic action', /pulse|periodic|cycle|timed|intermittent/i],
  ['Continuity of useful action', /continuous|no idle|continuous operation/i],
  ['Rushing through', /rapid|fast|quick|short pulse/i],
  ['Blessing in disguise', /reuse|waste|benefit|harmful effect|turn .* into/i],
  ['Feedback', /feedback|monitor|signal|indicator|detect|sensor/i],
  ['Intermediary', /intermedi|transfer|medium|temporary|fixture/i],
  ['Copying', /copy|model|twin|optical|digital/i],
  ['Cheap short-lived objects', /disposable|consumable|replaceable|single-use/i],
  ['Mechanics substitution', /electric|electromagnetic|optical|acoustic|thermal|software/i],
  ['Pneumatic or hydraulic construction', /air|gas|hydraulic|pneumatic|inflatable/i],
  ['Flexible shells and thin films', /film|membrane|flexible|shell|seal/i],
  ['Porous materials', /porous|filter|absorb|permeable/i],
  ['Color changes', /color|colour|optical|indicator|paint|transparent/i],
  ['Homogeneity', /homogeneous|identical|matching|compatible/i],
  ['Discarding and regenerating parts', /peel|regenerat|consumable|self-healing/i],
  ['Phase transitions', /phase|melting|freezing|vapor|condens|thermal storage/i],
  ['Thermal expansion', /thermal expansion|temperature compensation|expansion joint/i],
  ['Strong oxidizers', /oxid|oxygen|reactive atmosphere/i],
  ['Inert atmosphere', /nitrogen|vacuum|inert|neutral atmosphere/i],
  ['Composite materials', /composite|layered|fiber|graded/i],
]

const resourceRules = [
  ['Substance', /material|metal|powder|fluid|liquid|gas|magnetic|plastic|cement|wood|ice/i],
  ['Space', /space|geometry|shape|surface|inside|outside|cavity|channel/i],
  ['Time', /time|before|after|pulse|periodic|cycle|slow|fast|delay/i],
  ['Information', /signal|sensor|detec|monitor|data|control|indicator|optical/i],
  [
    'Field or energy',
    /heat|thermal|electric|magnetic|acoustic|ultrasonic|pressure|field|energy|noise|sound|vibration/i,
  ],
  ['Waste', /waste|scrap|discard|reuse|recovery|exhaust|harmful/i],
]

function stripTags(value) {
  return value
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;/gi, "'")
    .replace(/&[a-z]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name)
    if (entry.isDirectory()) files.push(...(await walk(fullPath)))
    else if (/\.htm$/i.test(entry.name)) files.push(fullPath)
  }
  return files
}

await mkdir(publicRoot, { recursive: true })
const htmlFiles = await walk(sourceRoot)
const catalog = []

for (const htmlFile of htmlFiles) {
  const html = await readFile(htmlFile, 'utf8')
  const titleMatch = html.match(/<title[^>]*>(.*?)<\/title>/is)
  const h1Match = html.match(/<h1[^>]*>(.*?)<\/h1>/is)
  const title = stripTags(
    titleMatch?.[1] ?? h1Match?.[1] ?? path.basename(htmlFile, path.extname(htmlFile)),
  )
  const imageMatch = html.match(/<img[^>]+(?:src|SRC)\s*=\s*["']([^"']+)/i)
  const imageName = imageMatch?.[1]?.split(/[\\/]/).pop()
  const bodyMatch = html.match(/<body[^>]*>(.*?)<\/body>/is)
  const bodyText = stripTags(bodyMatch?.[1] ?? html)
  const paragraphs = [...(bodyMatch?.[1] ?? html).matchAll(/<(?:p|P)[^>]*>(.*?)<\/(?:p|P)>/gis)]
    .map((match) => stripTags(match[1]))
    .filter((text) => text.length > 4)
  const description = paragraphs.slice(0, 3).join(' ').trim() || bodyText.slice(0, 500)
  const searchText = `${title} ${description} ${path.basename(htmlFile)}`

  let resolvedImage = ''
  if (imageName) {
    const relativeFolder = path
      .relative(sourceRoot, path.dirname(htmlFile))
      .replaceAll(path.sep, '/')
    const sourceAsset = path.join(path.dirname(htmlFile), imageName)
    const publicFolder = path.join(publicRoot, relativeFolder)
    await mkdir(publicFolder, { recursive: true })
    try {
      await copyFile(sourceAsset, path.join(publicFolder, imageName))
      resolvedImage = `/innovation-illustrations/${relativeFolder}/${encodeURIComponent(imageName).replaceAll('%5C', '/')}`
    } catch {
      resolvedImage = ''
    }
  }

  if (!resolvedImage) continue

  const principles = principleRules
    .filter(([, rule]) => rule.test(searchText))
    .map(([name]) => name)
    .slice(0, 4)
  const resources = resourceRules
    .filter(([, rule]) => rule.test(searchText))
    .map(([name]) => name)
    .slice(0, 3)
  const relativeFolder = path.relative(sourceRoot, path.dirname(htmlFile)).replaceAll(path.sep, '/')
  const category = relativeFolder.includes('/') ? relativeFolder.split('/')[0] : relativeFolder

  catalog.push({
    id: path.basename(htmlFile, path.extname(htmlFile)),
    title,
    description,
    image: resolvedImage,
    source: `/02 Innovation Material - to use for inspiration/02 Innovation Material - to use for inspiration/Illustrations/${relativeFolder}/${path.basename(htmlFile)}`,
    principles,
    resources,
    category,
  })
}

catalog.sort((left, right) => left.title.localeCompare(right.title, 'en'))
await mkdir(path.dirname(outputFile), { recursive: true })
await writeFile(outputFile, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8')
console.log(`Indexed ${catalog.length} illustration cases from ${htmlFiles.length} HTML files.`)

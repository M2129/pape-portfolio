#!/usr/bin/env node

/**
 * Crawl the public, sitemap-declared pages of breedlove.xyz and write a
 * structured JSON snapshot. It deliberately does not follow external links,
 * download assets, or submit forms.
 *
 * Usage:
 *   npm run scrape:breedlove
 *   node scripts/scrape-breedlove.mjs --out artifacts/custom.json
 */

import { createHash } from 'node:crypto'
import { mkdir, rename, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

const DEFAULT_URL = 'https://breedlove.xyz/'
const DEFAULT_OUTPUT = 'artifacts/breedlove.json'
const DEFAULT_DELAY_MS = 500
const DEFAULT_MAX_PAGES = 25
const REQUEST_TIMEOUT_MS = 20_000
const USER_AGENT = 'pape-dev-breedlove-scraper/1.0 (public-content-extractor)'

const NAMED_ENTITIES = new Map([
  ['amp', '&'],
  ['apos', "'"],
  ['copy', '©'],
  ['gt', '>'],
  ['hellip', '…'],
  ['laquo', '«'],
  ['ldquo', '“'],
  ['lsaquo', '‹'],
  ['lsquo', '‘'],
  ['lt', '<'],
  ['mdash', '—'],
  ['middot', '·'],
  ['nbsp', ' '],
  ['ndash', '–'],
  ['quot', '"'],
  ['raquo', '»'],
  ['rdquo', '”'],
  ['reg', '®'],
  ['rsaquo', '›'],
  ['rsquo', '’'],
  ['trade', '™'],
])

function printUsage() {
  console.log(`Usage: node scripts/scrape-breedlove.mjs [options]

Options:
  --url <url>        Site root to crawl (default: ${DEFAULT_URL})
  --out <path>       JSON destination (default: ${DEFAULT_OUTPUT})
  --delay <ms>       Minimum delay between requests (default: ${DEFAULT_DELAY_MS})
  --max-pages <n>    Maximum sitemap pages to crawl (default: ${DEFAULT_MAX_PAGES})
  --help             Show this help`)
}

function takeOptionValue(argumentsList, index, optionName) {
  const value = argumentsList[index + 1]

  if (!value || value.startsWith('--')) {
    throw new Error(`${optionName} requires a value.`)
  }

  return value
}

function positiveInteger(value, optionName) {
  const parsed = Number.parseInt(value, 10)

  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    throw new Error(`${optionName} must be a non-negative integer.`)
  }

  return parsed
}

function parseArguments(argumentsList) {
  const options = {
    url: DEFAULT_URL,
    output: DEFAULT_OUTPUT,
    delayMs: DEFAULT_DELAY_MS,
    maxPages: DEFAULT_MAX_PAGES,
  }

  for (let index = 0; index < argumentsList.length; index += 1) {
    const argument = argumentsList[index]

    if (argument === '--help') {
      printUsage()
      process.exit(0)
    }

    if (argument === '--url') {
      options.url = takeOptionValue(argumentsList, index, argument)
      index += 1
      continue
    }

    if (argument === '--out') {
      options.output = takeOptionValue(argumentsList, index, argument)
      index += 1
      continue
    }

    if (argument === '--delay') {
      options.delayMs = positiveInteger(takeOptionValue(argumentsList, index, argument), argument)
      index += 1
      continue
    }

    if (argument === '--max-pages') {
      options.maxPages = positiveInteger(takeOptionValue(argumentsList, index, argument), argument)
      index += 1
      continue
    }

    throw new Error(`Unknown option: ${argument}`)
  }

  return options
}

function asHttpUrl(value, label) {
  let url

  try {
    url = new URL(value)
  } catch {
    throw new Error(`${label} must be an absolute HTTP(S) URL.`)
  }

  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error(`${label} must use HTTP or HTTPS.`)
  }

  return url
}

function decodeHtml(value) {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z\d]+);/gi, (entity, encoded) => {
    const lowerCaseEncoded = encoded.toLowerCase()

    if (lowerCaseEncoded.startsWith('#x')) {
      const codePoint = Number.parseInt(lowerCaseEncoded.slice(2), 16)
      return isValidCodePoint(codePoint) ? String.fromCodePoint(codePoint) : entity
    }

    if (lowerCaseEncoded.startsWith('#')) {
      const codePoint = Number.parseInt(lowerCaseEncoded.slice(1), 10)
      return isValidCodePoint(codePoint) ? String.fromCodePoint(codePoint) : entity
    }

    return NAMED_ENTITIES.get(lowerCaseEncoded) ?? entity
  })
}

function isValidCodePoint(value) {
  return Number.isInteger(value) && value >= 0 && value <= 0x10ffff
}

function cleanText(fragment) {
  return decodeHtml(
    fragment
      .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, '')
      .replace(/<svg\b[^>]*>[\s\S]*?<\/svg\s*>/gi, '')
      .replace(/<!--([\s\S]*?)-->/g, '')
      .replace(/<(?:br|\/p|\/li|\/h[1-6]|\/blockquote|\/figcaption)\b[^>]*>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
  )
}

function parseAttributes(attributeSource) {
  const attributes = {}
  const expression = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g
  let match

  while ((match = expression.exec(attributeSource)) !== null) {
    const [, name, doubleQuoted, singleQuoted, unquoted] = match
    const value = doubleQuoted ?? singleQuoted ?? unquoted ?? ''
    attributes[name.toLowerCase()] = decodeHtml(value)
  }

  return attributes
}

function startTags(html, tagName) {
  const expression = new RegExp(`<${tagName}\\b([^>]*)>`, 'gi')
  const elements = []
  let match

  while ((match = expression.exec(html)) !== null) {
    elements.push({
      attributes: parseAttributes(match[1]),
      index: match.index,
    })
  }

  return elements
}

function pairedTags(html, tagName) {
  const expression = new RegExp(`<${tagName}\\b([^>]*)>([\\s\\S]*?)<\\/${tagName}\\s*>`, 'gi')
  const elements = []
  let match

  while ((match = expression.exec(html)) !== null) {
    elements.push({
      attributes: parseAttributes(match[1]),
      innerHtml: match[2],
      index: match.index,
    })
  }

  return elements
}

function namedSections(html) {
  const tagExpression = /<\/?section\b[^>]*>/gi
  const openSections = []
  const sections = []
  let match

  while ((match = tagExpression.exec(html)) !== null) {
    const tag = match[0]

    if (/^<\//.test(tag)) {
      const opening = openSections.pop()

      if (opening) {
        sections.push({
          attributes: opening.attributes,
          innerHtml: html.slice(opening.contentStart, match.index),
          index: opening.index,
        })
      }

      continue
    }

    if (!/\/>$/.test(tag)) {
      const openingTagEnd = tagExpression.lastIndex
      openSections.push({
        attributes: parseAttributes(tag.replace(/^<section\b/i, '').replace(/>$/, '')),
        contentStart: openingTagEnd,
        index: match.index,
      })
    }
  }

  return sections
    .filter((section) => section.attributes.id)
    .sort((first, second) => first.index - second.index)
}

function resolveUrl(value, pageUrl) {
  if (!value) return null

  try {
    return new URL(value, pageUrl).toString()
  } catch {
    return value
  }
}

function uniqueBy(values, key) {
  const seen = new Set()

  return values.filter((value) => {
    const identity = key(value)

    if (seen.has(identity)) return false
    seen.add(identity)
    return true
  })
}

function extractHeadings(html) {
  const headings = []
  const expression = /<h([1-6])\b([^>]*)>([\s\S]*?)<\/h\1\s*>/gi
  let match

  while ((match = expression.exec(html)) !== null) {
    const [, level, attributeSource, innerHtml] = match
    const text = cleanText(innerHtml)

    if (text) {
      const attributes = parseAttributes(attributeSource)
      headings.push({
        level: Number(level),
        id: attributes.id || null,
        text,
      })
    }
  }

  return headings
}

function extractTextBlocks(html) {
  const blocks = []
  const expression = /<(p|li|blockquote|figcaption)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi
  let match

  while ((match = expression.exec(html)) !== null) {
    const [, type, innerHtml] = match
    const text = cleanText(innerHtml)

    if (text) blocks.push({ type: type.toLowerCase(), text })
  }

  return uniqueBy(blocks, (block) => `${block.type}:${block.text}`)
}

function linkKind(url, pageUrl) {
  if (url.startsWith('mailto:')) return 'email'
  if (url.startsWith('tel:')) return 'telephone'
  if (url.startsWith('#')) return 'fragment'

  try {
    return new URL(url).origin === new URL(pageUrl).origin ? 'internal' : 'external'
  } catch {
    return 'other'
  }
}

function extractLinks(html, pageUrl) {
  const links = pairedTags(html, 'a')
    .map(({ attributes, innerHtml }) => {
      const href = resolveUrl(attributes.href, pageUrl)

      if (!href) return null

      return {
        url: href,
        kind: linkKind(attributes.href, pageUrl),
        text: cleanText(innerHtml) || null,
        ariaLabel: attributes['aria-label'] || null,
        target: attributes.target || null,
        rel: attributes.rel || null,
      }
    })
    .filter(Boolean)

  return uniqueBy(links, (link) => `${link.url}|${link.text}|${link.ariaLabel}`)
}

function extractImages(html, pageUrl) {
  return uniqueBy(
    startTags(html, 'img')
      .map(({ attributes }) => {
        const url = resolveUrl(attributes.src, pageUrl)
        if (!url) return null

        return {
          type: 'image',
          url,
          alt: attributes.alt ?? null,
          width: attributes.width ? Number(attributes.width) || attributes.width : null,
          height: attributes.height ? Number(attributes.height) || attributes.height : null,
          loading: attributes.loading || null,
        }
      })
      .filter(Boolean),
    (image) => `${image.url}|${image.alt}`,
  )
}

function extractVideos(html, pageUrl) {
  return uniqueBy(
    pairedTags(html, 'video').map(({ attributes, innerHtml }) => {
      const sources = startTags(innerHtml, 'source')
        .map(({ attributes: sourceAttributes }) => {
          const url = resolveUrl(sourceAttributes.src, pageUrl)
          return url ? { url, type: sourceAttributes.type || null } : null
        })
        .filter(Boolean)

      const directSource = resolveUrl(attributes.src, pageUrl)
      if (directSource) sources.unshift({ url: directSource, type: attributes.type || null })

      return {
        type: 'video',
        poster: resolveUrl(attributes.poster, pageUrl),
        ariaLabel: attributes['aria-label'] || null,
        controls: Object.hasOwn(attributes, 'controls'),
        preload: attributes.preload || null,
        sources: uniqueBy(sources, (source) => `${source.url}|${source.type}`),
      }
    }),
    (video) => `${video.poster}|${video.ariaLabel}|${video.sources.map((source) => source.url).join('|')}`,
  )
}

function extractMedia(html, pageUrl) {
  return [...extractImages(html, pageUrl), ...extractVideos(html, pageUrl)]
}

function extractForms(html) {
  return pairedTags(html, 'form').map(({ attributes, innerHtml }) => ({
    action: attributes.action || null,
    method: (attributes.method || 'get').toLowerCase(),
    fields: [...startTags(innerHtml, 'input'), ...startTags(innerHtml, 'textarea'), ...startTags(innerHtml, 'select')]
      .map(({ attributes: field }) => ({
        name: field.name || null,
        type: field.type || null,
        required: Object.hasOwn(field, 'required'),
        placeholder: field.placeholder || null,
      })),
  }))
}

function extractMetadata(html, pageUrl) {
  const meta = {}
  const openGraph = {}
  const twitter = {}

  for (const { attributes } of startTags(html, 'meta')) {
    const key = attributes.name || attributes.property
    const content = attributes.content
    if (!key || !content) continue

    const lowerCaseKey = key.toLowerCase()

    if (lowerCaseKey.startsWith('og:')) {
      openGraph[lowerCaseKey.slice(3)] = content
    } else if (lowerCaseKey.startsWith('twitter:')) {
      twitter[lowerCaseKey.slice(8)] = content
    } else {
      meta[lowerCaseKey] = content
    }
  }

  const canonical = startTags(html, 'link')
    .find(({ attributes }) => attributes.rel?.toLowerCase().split(/\s+/).includes('canonical'))

  const htmlTag = startTags(html, 'html')[0]

  return {
    title: cleanText(pairedTags(html, 'title')[0]?.innerHtml || ''),
    language: htmlTag?.attributes.lang || null,
    description: meta.description || null,
    canonical: resolveUrl(canonical?.attributes.href, pageUrl),
    themeColor: meta['theme-color'] || null,
    openGraph,
    twitter,
  }
}

function extractStructuredData(html) {
  return pairedTags(html, 'script')
    .filter(({ attributes }) => attributes.type?.toLowerCase() === 'application/ld+json')
    .flatMap(({ innerHtml }) => {
      try {
        const parsed = JSON.parse(innerHtml.trim())
        return Array.isArray(parsed) ? parsed : [parsed]
      } catch {
        return []
      }
    })
}

function cropEnclosingHeroSection(section, pageHtml) {
  if (section.attributes.id !== 'top' || section.innerHtml.length < pageHtml.length * 0.7) {
    return section.innerHtml
  }

  const nextNamedSection = /<section\b(?=[^>]*\bid\s*=\s*["'](?!top["'])[^"']+["'])[^>]*>/i.exec(section.innerHtml)

  return nextNamedSection ? section.innerHtml.slice(0, nextNamedSection.index) : section.innerHtml
}

function extractSections(html, pageUrl) {
  return namedSections(html).map((section) => {
    const fragment = cropEnclosingHeroSection(section, html)
    const headings = extractHeadings(fragment)
    const blocks = extractTextBlocks(fragment)

    return {
      id: section.attributes.id,
      headings,
      paragraphs: blocks.filter((block) => block.type === 'p').map((block) => block.text),
      text: blocks.map((block) => block.text).join('\n\n'),
      links: extractLinks(fragment, pageUrl),
      media: extractMedia(fragment, pageUrl),
    }
  })
}

function extractPage(resource) {
  const html = resource.body
  const pageUrl = resource.finalUrl

  return {
    source: {
      requestedUrl: resource.requestedUrl,
      finalUrl: pageUrl,
      fetchedAt: new Date().toISOString(),
      status: resource.status,
      contentType: resource.contentType,
      sha256: createHash('sha256').update(html).digest('hex'),
    },
    metadata: extractMetadata(html, pageUrl),
    structuredData: extractStructuredData(html),
    sections: extractSections(html, pageUrl),
    links: extractLinks(html, pageUrl),
    media: extractMedia(html, pageUrl),
    forms: extractForms(html),
  }
}

function parseRobots(text) {
  const groups = []
  const sitemaps = []
  let agents = []
  let rules = []

  function closeGroup() {
    if (agents.length > 0) groups.push({ agents, rules })
    agents = []
    rules = []
  }

  for (const sourceLine of text.split(/\r?\n/)) {
    const line = sourceLine.replace(/#.*/, '').trim()
    if (!line) continue

    const separator = line.indexOf(':')
    if (separator === -1) continue

    const field = line.slice(0, separator).trim().toLowerCase()
    const value = line.slice(separator + 1).trim()

    if (field === 'user-agent') {
      if (rules.length > 0) closeGroup()
      agents.push(value.toLowerCase())
      continue
    }

    if (field === 'allow' || field === 'disallow') {
      if (agents.length > 0) rules.push({ type: field, path: value })
      continue
    }

    if (field === 'sitemap') sitemaps.push(value)
  }

  closeGroup()
  return { groups, sitemaps }
}

function rulesForUserAgent(robots) {
  const agent = USER_AGENT.toLowerCase()
  const matchingGroups = robots.groups.filter(({ agents }) => agents.some((candidate) => candidate === '*' || agent.includes(candidate)))

  if (matchingGroups.length === 0) return []

  const longestAgentMatch = Math.max(
    ...matchingGroups.flatMap(({ agents }) => agents.filter((candidate) => candidate !== '*' && agent.includes(candidate)).map((candidate) => candidate.length)),
    0,
  )

  return matchingGroups
    .filter(({ agents }) => agents.includes('*') || agents.some((candidate) => candidate.length === longestAgentMatch && agent.includes(candidate)))
    .flatMap(({ rules }) => rules)
}

function robotsDecision(url, rules) {
  const target = new URL(url)
  const path = `${target.pathname}${target.search}`
  const matches = rules
    .filter((rule) => rule.path && path.startsWith(rule.path))
    .sort((first, second) => second.path.length - first.path.length || (first.type === 'allow' ? -1 : 1))

  if (matches.length === 0) return { allowed: true, matchedRule: null }

  const matchedRule = matches[0]
  return { allowed: matchedRule.type === 'allow', matchedRule }
}

function sitemapUrls(xml, rootUrl) {
  const urls = []
  const expression = /<loc\b[^>]*>([\s\S]*?)<\/loc\s*>/gi
  let match

  while ((match = expression.exec(xml)) !== null) {
    const value = cleanText(match[1])
    if (!value) continue

    try {
      const url = new URL(value, rootUrl)
      if (url.origin === rootUrl.origin) urls.push(url.toString())
    } catch {
      // Ignore malformed sitemap entries rather than attempting to fetch them.
    }
  }

  return uniqueBy(urls, (url) => url)
}

function delay(milliseconds) {
  return new Promise((resolveDelay) => setTimeout(resolveDelay, milliseconds))
}

function createFetcher(delayMs) {
  let lastRequestAt = 0

  return async function fetchText(url, accept) {
    const remainingDelay = delayMs - (Date.now() - lastRequestAt)
    if (remainingDelay > 0) await delay(remainingDelay)

    const requestedUrl = url.toString()
    const response = await fetch(requestedUrl, {
      headers: {
        Accept: accept,
        'User-Agent': USER_AGENT,
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
    const body = await response.text()
    lastRequestAt = Date.now()

    return {
      requestedUrl,
      finalUrl: response.url,
      status: response.status,
      contentType: response.headers.get('content-type') || null,
      body,
    }
  }
}

function assertSuccessful(resource, label) {
  if (resource.status < 200 || resource.status >= 300) {
    throw new Error(`${label} returned HTTP ${resource.status}.`)
  }
}

async function writeJsonAtomically(outputPath, data) {
  const absolutePath = resolve(outputPath)
  const temporaryPath = `${absolutePath}.${process.pid}.tmp`

  await mkdir(dirname(absolutePath), { recursive: true })
  await writeFile(temporaryPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
  await rename(temporaryPath, absolutePath)
  return absolutePath
}

async function run(options) {
  const rootUrl = asHttpUrl(options.url, '--url')
  const fetchText = createFetcher(options.delayMs)
  const robotsUrl = new URL('/robots.txt', rootUrl)
  const robotsResource = await fetchText(robotsUrl, 'text/plain, */*;q=0.1')

  if (robotsResource.status !== 404) assertSuccessful(robotsResource, 'robots.txt')

  const robots = robotsResource.status === 404
    ? { groups: [], sitemaps: [] }
    : parseRobots(robotsResource.body)
  const applicableRules = rulesForUserAgent(robots)
  const sitemapCandidate = robots.sitemaps
    .map((value) => {
      try {
        return new URL(value, rootUrl)
      } catch {
        return null
      }
    })
    .find((url) => url?.origin === rootUrl.origin) ?? new URL('/sitemap.xml', rootUrl)
  const sitemapResource = await fetchText(sitemapCandidate, 'application/xml, text/xml, */*;q=0.1')

  if (sitemapResource.status !== 404) assertSuccessful(sitemapResource, 'sitemap.xml')

  const declaredUrls = sitemapResource.status === 404
    ? [rootUrl.toString()]
    : sitemapUrls(sitemapResource.body, rootUrl)
  const pagesToCrawl = (declaredUrls.length > 0 ? declaredUrls : [rootUrl.toString()]).slice(0, options.maxPages)
  const pages = []
  const skippedUrls = []

  for (const pageUrl of pagesToCrawl) {
    const decision = robotsDecision(pageUrl, applicableRules)

    if (!decision.allowed) {
      skippedUrls.push({ url: pageUrl, reason: 'disallowed-by-robots', matchedRule: decision.matchedRule })
      continue
    }

    const pageResource = await fetchText(new URL(pageUrl), 'text/html, application/xhtml+xml;q=0.9, */*;q=0.1')
    assertSuccessful(pageResource, pageUrl)

    if (!pageResource.contentType?.toLowerCase().includes('text/html')) {
      skippedUrls.push({ url: pageUrl, reason: `non-html-content-type:${pageResource.contentType || 'unknown'}`, matchedRule: null })
      continue
    }

    pages.push(extractPage(pageResource))
  }

  const output = {
    scraper: {
      name: 'pape-dev-breedlove-scraper',
      version: 1,
      userAgent: USER_AGENT,
      fetchedAt: new Date().toISOString(),
      scope: 'Public same-origin pages declared in the sitemap only. External links, assets, and forms are not fetched.',
    },
    crawl: {
      rootUrl: rootUrl.toString(),
      robots: {
        url: robotsUrl.toString(),
        status: robotsResource.status,
        applicableRules,
      },
      sitemap: {
        url: sitemapCandidate.toString(),
        status: sitemapResource.status,
        declaredUrls,
      },
      pagesCrawled: pages.length,
      skippedUrls,
    },
    pages,
  }

  const outputPath = await writeJsonAtomically(options.output, output)
  console.log(`Scraped ${pages.length} page(s) to ${outputPath}`)
}

try {
  await run(parseArguments(process.argv.slice(2)))
} catch (error) {
  console.error(`Scrape failed: ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
}

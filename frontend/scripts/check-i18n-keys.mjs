#!/usr/bin/env node
/**
 * CI guard for the static vue-i18n JSON packs.
 * 1. Every locale must ship the same per-module JSON files and identical key paths.
 * 2. Every static translation key referenced in src/ must exist in the English source pack.
 * 3. Dynamic keys (template literals with a static prefix) must point to an existing object node.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

const rootArg = process.argv.indexOf('--root')
const ROOT = resolve(rootArg >= 0 ? process.argv[rootArg + 1] || '.' : process.cwd())
const LOCALES_DIR = join(ROOT, 'src/locales')
const SOURCE_DIR = join(LOCALES_DIR, 'en-US')
const SRC_DIR = join(ROOT, 'src')
const errors = []

const locales = readdirSync(LOCALES_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !entry.name.startsWith('__'))
  .map((entry) => entry.name)
  .sort()

if (!locales.includes('en-US') || locales.length < 2) {
  errors.push('src/locales must contain en-US and at least one additional locale directory')
}

const jsonFiles = (dir) =>
  readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .sort()

const flatten = (value, prefix = '') => {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return [prefix]
  return Object.entries(value).flatMap(([key, child]) =>
    flatten(child, prefix ? `${prefix}.${key}` : key)
  )
}

const hasNode = (value, path) => {
  let current = value
  for (const segment of path.split('.')) {
    if (!current || typeof current !== 'object' || !(segment in current)) return false
    current = current[segment]
  }
  return true
}

const sourceFiles = jsonFiles(SOURCE_DIR)
const sourcePacks = Object.fromEntries(
  sourceFiles.map((file) => [file, JSON.parse(readFileSync(join(SOURCE_DIR, file), 'utf8'))])
)
const sourceTree = Object.fromEntries(
  sourceFiles.map((file) => [file.replace(/\.json$/, ''), sourcePacks[file]])
)
const sourceKeys = new Set(
  Object.entries(sourceTree).flatMap(([ns, pack]) => flatten(pack, ns))
)
const namespaces = new Set(Object.keys(sourceTree))

// 1 & 2. Locale parity
for (const locale of locales) {
  const dir = join(LOCALES_DIR, locale)
  const files = jsonFiles(dir)

  if (locale !== 'en-US') {
    for (const missing of sourceFiles.filter((f) => !files.includes(f))) {
      errors.push(`[${locale}] missing module pack: ${missing}`)
    }
    for (const extra of files.filter((f) => !sourceFiles.includes(f))) {
      errors.push(`[${locale}] extra module pack not in en-US: ${extra}`)
    }
  }

  const localeKeys = new Set()
  for (const file of files) {
    let data
    try {
      data = JSON.parse(readFileSync(join(dir, file), 'utf8'))
    } catch (err) {
      errors.push(`[${locale}/${file}] invalid JSON: ${err.message}`)
      continue
    }
    for (const key of flatten(data, file.replace(/\.json$/, ''))) localeKeys.add(key)
  }

  if (locale !== 'en-US') {
    for (const key of sourceKeys) {
      if (!localeKeys.has(key)) errors.push(`[${locale}] missing key: ${key}`)
    }
    for (const key of localeKeys) {
      if (!sourceKeys.has(key)) errors.push(`[${locale}] extra key (not in en-US): ${key}`)
    }
  }
}

// 3. Static key references in source code
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) return walk(full)
    return /\.(ts|vue)$/.test(entry.name) ? [full] : []
  })

const ns = [...namespaces].join('|')
const staticKeyPattern = new RegExp(`^(${ns})\\.[A-Za-z0-9_.-]+$`)
const dynamicPrefixPattern = new RegExp(`^(${ns})\\.[A-Za-z0-9_.]*\\$\\{`)
// Translation calls and i18n key catalog fields; avoids flagging ordinary object properties.
const keyRefPattern = new RegExp(
  `(?:\\$?[tmt]e?\\(|\\b(?:title|parent|label|description|name|time)\\s*:\\s*)(['"\`])((?:\\\\.|(?!\\1)[^\\\\])*)\\1`,
  'g'
)

const checkKey = (content, rel, lineNo) => {
  if (staticKeyPattern.test(content) && !sourceKeys.has(content)) {
    errors.push(`${rel}:${lineNo} missing translation key: ${content}`)
  }
  const dynamic = content.match(dynamicPrefixPattern)
  if (dynamic) {
    const prefix = dynamic[0].slice(0, -2).replace(/\.$/, '')
    if (!hasNode(sourceTree, prefix)) {
      errors.push(`${rel}:${lineNo} dynamic key prefix not found: ${prefix}.*`)
    }
  }
}

let scannedFiles = 0
for (const file of walk(SRC_DIR)) {
  if (file.startsWith(LOCALES_DIR)) continue
  scannedFiles += 1
  const text = readFileSync(file, 'utf8')
  const rel = relative(ROOT, file).replace(/\\/g, '/')

  text.split('\n').forEach((rawLine, index) => {
    const line = rawLine.trim()
    if (!line || line.startsWith('//') || line.startsWith('*') || line.startsWith('/*')) return
    for (const match of line.matchAll(keyRefPattern)) {
      checkKey(match[2], rel, index + 1)
    }
  })
}

if (errors.length) {
  console.error(`i18n check failed (${errors.length} issue${errors.length === 1 ? '' : 's'}):`)
  for (const error of errors) console.error(`  - ${error}`)
  process.exit(1)
}

console.log(
  `i18n check passed: ${locales.length} locales, ${sourceFiles.length} module packs, ` +
    `${sourceKeys.size} keys, ${scannedFiles} source files scanned.`
)

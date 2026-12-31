import { afterEach, describe, expect, it, vi } from 'vitest'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  applyLocale,
  detectSystemLocale,
  i18n,
  matchLocale,
  resolveElementLocale,
  resolveIntlLocale,
  resolveLocale,
} from '../index'
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatInteger,
  formatLongDate,
  formatNumber,
  formatPercent,
  formatTime,
} from '../format'
import { resolveRouteTitleKey, syncDocumentTitle } from '@/router/title'

const LOCALES_DIR = resolve(process.cwd(), 'src/locales')
const CHECKER = resolve(process.cwd(), 'scripts/check-i18n-keys.mjs')
const tempDirs: string[] = []

const flatKeys = (value: unknown, prefix = ''): string[] => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [prefix]
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    flatKeys(child, prefix ? `${prefix}.${key}` : key)
  )
}

afterEach(() => {
  applyLocale(DEFAULT_LOCALE)
  while (tempDirs.length) rmSync(tempDirs.pop()!, { recursive: true, force: true })
})

describe('static JSON language packs', () => {
  it('ships identical module packs and key paths for all supported locales', () => {
    const dirs = readdirSync(LOCALES_DIR, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith('__'))
      .map((entry) => entry.name)
      .sort()
    expect(dirs).toEqual(SUPPORTED_LOCALES.map((item) => item.value).sort())

    const packs = (locale: string) =>
      readdirSync(join(LOCALES_DIR, locale))
        .filter((file) => file.endsWith('.json'))
        .sort()
        .map((file) => ({
          module: file,
          keys: flatKeys(
            JSON.parse(readFileSync(join(LOCALES_DIR, locale, file), 'utf8')),
            file.replace(/\.json$/, '')
          ),
        }))

    const source = packs('en-US')
    for (const locale of dirs.slice(1)) {
      expect(packs(locale)).toEqual(source)
    }
  })

  it('resolves persisted locales and Element Plus locales together', () => {
    expect(resolveLocale('zh-TW')).toBe('zh-TW')
    expect(resolveLocale('fr-FR')).toBe(DEFAULT_LOCALE)
    expect(resolveIntlLocale('zh-CN')).toBe('zh-CN')
    expect(resolveElementLocale('zh-CN').name).toBe('zh-cn')
    expect(resolveElementLocale('zh-TW').name).toBe('zh-tw')
    expect(resolveElementLocale('en-US').name).toBe('en')
    expect(resolveElementLocale('invalid').name).toBe('en')
  })

  it('syncs vue-i18n and <html lang> through applyLocale', () => {
    expect(applyLocale('zh-CN')).toBe('zh-CN')
    expect(i18n.global.locale.value).toBe('zh-CN')
    expect(document.documentElement.lang).toBe('zh-CN')
    expect(i18n.global.t('menu.workbench')).toBe('工作台')
    expect(applyLocale('zh-TW')).toBe('zh-TW')
    expect(i18n.global.t('menu.workbench')).toBe('工作台')
  })

  it('maps computer language tags to the supported locales', () => {
    expect(matchLocale('zh-CN')).toBe('zh-CN')
    expect(matchLocale('zh-Hans-CN')).toBe('zh-CN')
    expect(matchLocale('zh-SG')).toBe('zh-CN')
    expect(matchLocale('zh')).toBe('zh-CN')
    expect(matchLocale('zh-TW')).toBe('zh-TW')
    expect(matchLocale('zh-Hant')).toBe('zh-TW')
    expect(matchLocale('zh-HK')).toBe('zh-TW')
    expect(matchLocale('zh_MO')).toBe('zh-TW')
    expect(matchLocale('en-US')).toBe('en-US')
    expect(matchLocale('en-GB')).toBe('en-US')
    expect(matchLocale('fr-FR')).toBeNull()
    expect(matchLocale('')).toBeNull()
    expect(matchLocale(null)).toBeNull()
  })

  it('detects the computer language from navigator.languages', () => {
    const spy = vi.spyOn(navigator, 'languages', 'get')
    spy.mockReturnValue(['fr-FR', 'zh-HK', 'en-US'])
    expect(detectSystemLocale()).toBe('zh-TW')
    spy.mockReturnValue(['de-DE'])
    expect(detectSystemLocale()).toBe(DEFAULT_LOCALE)
    spy.mockRestore()
  })
})

describe('date and currency formatting', () => {
  const sample = new Date(2026, 11, 28, 9, 5, 3)

  it('formats dates and numbers using the active locale templates', () => {
    applyLocale('en-US')
    expect(formatDate(sample)).toBe('12/28/2026')
    expect(formatDateTime(sample)).toBe('12/28/2026, 09:05')
    expect(formatTime(sample)).toBe('09:05:03')
    expect(formatLongDate(sample)).toContain('December')
    expect(formatNumber(12345.6)).toBe('12,345.6')
    expect(formatInteger(12345.6)).toBe('12,346')
    expect(formatPercent(0.256)).toBe('25.6%')
    expect(formatCurrency(1234.5)).toMatch(/CN¥|¥/)

    applyLocale('zh-CN')
    expect(formatDate(sample)).toBe('2026/12/28')
    expect(formatDateTime(sample)).toBe('2026/12/28 09:05')
    expect(formatLongDate(sample)).toContain('12月28日')
    expect(formatCurrency(1234.5)).toContain('¥')
    expect(formatCurrency(99.9, 'USD')).toContain('$')
  })

  it('returns empty strings for invalid inputs', () => {
    expect(formatDate('not-a-date')).toBe('')
    expect(formatDateTime(NaN)).toBe('')
    expect(formatNumber(Number.NaN)).toBe('')
    expect(formatCurrency(Number.POSITIVE_INFINITY)).toBe('')
  })
})

describe('route title localization', () => {
  it('resolves title keys from route metadata and updates document.title', () => {
    const route = {
      path: '/workbench',
      meta: { title: 'menu.workbench' },
    } as never
    expect(resolveRouteTitleKey(route)).toBe('menu.workbench')
    applyLocale('en-US')
    syncDocumentTitle(route)
    expect(document.title).toBe('Workbench - AMMS Admin')
    applyLocale('zh-CN')
    syncDocumentTitle(route)
    expect(document.title).toBe('工作台 - AMMS Admin')

    const login = { path: '/login', meta: { title: 'login.title' } } as never
    syncDocumentTitle(login)
    expect(document.title).toBe('登录 - AMMS Admin')
  })
})

describe('CI missing-key checker', () => {
  const makeFixture = () => {
    const dir = mkdtempSync(join(tmpdir(), 'amms-i18n-'))
    tempDirs.push(dir)
    const locales = join(dir, 'src/locales')
    for (const locale of ['en-US', 'zh-CN']) {
      mkdirSync(join(locales, locale), { recursive: true })
      writeFileSync(join(locales, locale, 'app.json'), JSON.stringify({ name: 'AMMS' }))
    }
    mkdirSync(join(dir, 'src/views'), { recursive: true })
    return dir
  }

  it('passes when keys match and all referenced keys exist', () => {
    const dir = makeFixture()
    writeFileSync(join(dir, 'src/views/demo.ts'), "const k = t('app.name')\n")
    const output = execFileSync('node', [CHECKER, '--root', dir], { encoding: 'utf8' })
    expect(output).toContain('i18n check passed')
  })

  it('fails on a missing locale key or an unknown static reference', () => {
    const dir = makeFixture()
    writeFileSync(join(dir, 'src/locales/zh-CN/app.json'), JSON.stringify({}))
    expect(() => execFileSync('node', [CHECKER, '--root', dir], { encoding: 'utf8' })).toThrow()

    writeFileSync(join(dir, 'src/locales/zh-CN/app.json'), JSON.stringify({ name: 'AMMS' }))
    writeFileSync(join(dir, 'src/views/demo.ts'), "const k = t('app.missing')\n")
    expect(() => execFileSync('node', [CHECKER, '--root', dir], { encoding: 'utf8' })).toThrow(
      /missing translation key: app\.missing/
    )
  })
})

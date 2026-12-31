export type LocaleKey = 'en-US' | 'zh-CN' | 'zh-TW'

export interface LocaleOption {
  value: LocaleKey
  label: string
  /** Native display name shown in language pickers */
  nativeLabel: string
  /** BCP 47 tag used by Intl and the `<html lang>` attribute */
  intl: string
}

export const SUPPORTED_LOCALES: LocaleOption[] = [
  { value: 'en-US', label: 'English', nativeLabel: 'English', intl: 'en-US' },
  { value: 'zh-CN', label: 'Chinese (Simplified)', nativeLabel: '简体中文', intl: 'zh-CN' },
  { value: 'zh-TW', label: 'Chinese (Traditional)', nativeLabel: '繁體中文', intl: 'zh-TW' },
]

export const DEFAULT_LOCALE: LocaleKey = 'en-US'

/** Resolve a persisted locale, falling back to the default when unsupported. */
export function resolveLocale(value: string | null | undefined): LocaleKey {
  return SUPPORTED_LOCALES.find((item) => item.value === value)?.value ?? DEFAULT_LOCALE
}

/** Match one BCP 47 language tag (e.g. zh-HK, en-GB) to a supported locale; null when unsupported */
export function matchLocale(tag: string | null | undefined): LocaleKey | null {
  if (!tag) return null
  const normalized = tag.trim().toLowerCase().replace(/_/g, '-')
  if (!normalized) return null
  const [language] = normalized.split('-')
  if (language === 'zh') {
    // Traditional Chinese: Hant script or Taiwan / Hong Kong / Macao regions
    const traditional =
      /(?:^|-)hant(?:-|$)/.test(normalized) || /-(?:tw|hk|mo)(?:-|$)/.test(normalized)
    return traditional ? 'zh-TW' : 'zh-CN'
  }
  if (language === 'en') return 'en-US'
  return null
}

/** Resolve the computer/browser language (navigator.languages) to a supported locale */
export function detectSystemLocale(): LocaleKey {
  if (typeof navigator === 'undefined') return DEFAULT_LOCALE
  const languages = navigator.languages
  const tags = languages && languages.length ? languages : [navigator.language]
  for (const tag of tags) {
    const matched = matchLocale(tag)
    if (matched) return matched
  }
  return DEFAULT_LOCALE
}

/** Resolve the Intl/BCP 47 tag of a locale key. */
export function resolveIntlLocale(value: string | null | undefined): string {
  return SUPPORTED_LOCALES.find((item) => item.value === resolveLocale(value))?.intl ?? 'en-US'
}

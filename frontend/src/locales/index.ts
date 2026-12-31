import { createI18n } from 'vue-i18n'
import { DEFAULT_LOCALE, resolveLocale, type LocaleKey } from './config'
import { LOCALE_MESSAGES, type MessageSchema } from './messages'
import { DATETIME_FORMATS, NUMBER_FORMATS } from './formats'

export {
  SUPPORTED_LOCALES,
  DEFAULT_LOCALE,
  resolveLocale,
  resolveIntlLocale,
  matchLocale,
  detectSystemLocale,
} from './config'
export type { LocaleKey, LocaleOption } from './config'
export { ELEMENT_LOCALES, resolveElementLocale } from './element-locale'
export { DATETIME_FORMATS, NUMBER_FORMATS } from './formats'
export type { DateTimeFormatKey, NumberFormatKey } from './formats'
export type { MessageSchema } from './messages'

/** Static language packs: no network fetch, deterministic bundle, three locales in sync. */
export const i18n = createI18n<MessageSchema, LocaleKey, false>({
  legacy: false,
  locale: DEFAULT_LOCALE,
  fallbackLocale: DEFAULT_LOCALE,
  messages: LOCALE_MESSAGES,
  datetimeFormats: DATETIME_FORMATS,
  numberFormats: NUMBER_FORMATS,
  missingWarn: import.meta.env.DEV,
  fallbackWarn: import.meta.env.DEV,
})

/** Apply a locale to vue-i18n and `<html lang>` in one place. */
export function applyLocale(value: string | null | undefined): LocaleKey {
  const resolved = resolveLocale(value)
  if (i18n.global.locale.value !== resolved) i18n.global.locale.value = resolved
  if (typeof document !== 'undefined') document.documentElement.lang = resolved
  return resolved
}

export default i18n

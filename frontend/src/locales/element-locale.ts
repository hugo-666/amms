import type { Language } from 'element-plus/es/locale'
import en from 'element-plus/es/locale/lang/en'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import zhTw from 'element-plus/es/locale/lang/zh-tw'
import { DEFAULT_LOCALE, resolveLocale, type LocaleKey } from './config'

/** Element Plus internal copy (date picker, select, pagination, upload...) follows the app locale. */
export const ELEMENT_LOCALES: Record<LocaleKey, Language> = {
  'en-US': en,
  'zh-CN': zhCn,
  'zh-TW': zhTw,
}

export function resolveElementLocale(value: string | null | undefined): Language {
  return ELEMENT_LOCALES[resolveLocale(value)] ?? ELEMENT_LOCALES[DEFAULT_LOCALE]
}

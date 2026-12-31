import { i18n, resolveIntlLocale, resolveLocale, NUMBER_FORMATS, type LocaleKey } from './index'

const toDate = (value: Date | number | string): Date => {
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? new Date(NaN) : date
}

const activeLocale = (locale?: LocaleKey): LocaleKey => resolveLocale(locale ?? i18n.global.locale.value)

/** Format a date using the active locale's `date` template. */
export function formatDate(value: Date | number | string, locale?: LocaleKey): string {
  const date = toDate(value)
  return Number.isNaN(date.getTime()) ? '' : i18n.global.d(date, 'date', activeLocale(locale))
}

/** Format a date and time using the active locale's `datetime` template. */
export function formatDateTime(value: Date | number | string, locale?: LocaleKey): string {
  const date = toDate(value)
  return Number.isNaN(date.getTime()) ? '' : i18n.global.d(date, 'datetime', activeLocale(locale))
}

/** Format a time of day using the active locale's `time` template. */
export function formatTime(value: Date | number | string, locale?: LocaleKey): string {
  const date = toDate(value)
  return Number.isNaN(date.getTime()) ? '' : i18n.global.d(date, 'time', activeLocale(locale))
}

/** Format a long, human-readable date using the active locale's `long` template. */
export function formatLongDate(value: Date | number | string, locale?: LocaleKey): string {
  const date = toDate(value)
  return Number.isNaN(date.getTime()) ? '' : i18n.global.d(date, 'long', activeLocale(locale))
}

/** Format a decimal number using the active locale's separators. */
export function formatNumber(value: number, locale?: LocaleKey): string {
  return Number.isFinite(value) ? i18n.global.n(value, 'decimal', activeLocale(locale)) : ''
}

/** Format an integer using the active locale's separators. */
export function formatInteger(value: number, locale?: LocaleKey): string {
  return Number.isFinite(value) ? i18n.global.n(value, 'integer', activeLocale(locale)) : ''
}

/** Format a ratio (0.25 -> 25%) using the active locale's percent template. */
export function formatPercent(value: number, locale?: LocaleKey): string {
  return Number.isFinite(value) ? i18n.global.n(value, 'percent', activeLocale(locale)) : ''
}

/** Format an amount of money; defaults to CNY and follows the active locale's symbol/placement. */
export function formatCurrency(value: number, currency?: string, locale?: LocaleKey): string {
  if (!Number.isFinite(value)) return ''
  const resolved = activeLocale(locale)
  const options: Intl.NumberFormatOptions = {
    ...NUMBER_FORMATS[resolved].currency,
    ...(currency ? { currency } : {}),
  }
  return new Intl.NumberFormat(resolveIntlLocale(resolved), options).format(value)
}

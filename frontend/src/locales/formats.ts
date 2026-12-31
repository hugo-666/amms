import type { LocaleKey } from './config'

export type DateTimeFormatKey = 'date' | 'datetime' | 'time' | 'long'
export type NumberFormatKey = 'decimal' | 'integer' | 'currency' | 'percent'

/** Locale-aware date/time templates registered in vue-i18n (`d()`). */
export const DATETIME_FORMATS: Record<LocaleKey, Record<DateTimeFormatKey, Intl.DateTimeFormatOptions>> = {
  'en-US': {
    date: { year: 'numeric', month: '2-digit', day: '2-digit' },
    datetime: {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    },
    time: { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' },
    long: { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' },
  },
  'zh-CN': {
    date: { year: 'numeric', month: '2-digit', day: '2-digit' },
    datetime: {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    },
    time: { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' },
    long: { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' },
  },
  'zh-TW': {
    date: { year: 'numeric', month: '2-digit', day: '2-digit' },
    datetime: {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    },
    time: { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' },
    long: { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' },
  },
}

/** Locale-aware number templates registered in vue-i18n (`n()`); CNY is the default currency. */
export const NUMBER_FORMATS: Record<LocaleKey, Record<NumberFormatKey, Intl.NumberFormatOptions>> = {
  'en-US': {
    decimal: { style: 'decimal', minimumFractionDigits: 0, maximumFractionDigits: 2 },
    integer: { style: 'decimal', maximumFractionDigits: 0 },
    currency: { style: 'currency', currency: 'CNY', currencyDisplay: 'narrowSymbol' },
    percent: { style: 'percent', maximumFractionDigits: 1 },
  },
  'zh-CN': {
    decimal: { style: 'decimal', minimumFractionDigits: 0, maximumFractionDigits: 2 },
    integer: { style: 'decimal', maximumFractionDigits: 0 },
    currency: { style: 'currency', currency: 'CNY', currencyDisplay: 'symbol' },
    percent: { style: 'percent', maximumFractionDigits: 1 },
  },
  'zh-TW': {
    decimal: { style: 'decimal', minimumFractionDigits: 0, maximumFractionDigits: 2 },
    integer: { style: 'decimal', maximumFractionDigits: 0 },
    currency: { style: 'currency', currency: 'CNY', currencyDisplay: 'symbol' },
    percent: { style: 'percent', maximumFractionDigits: 1 },
  },
}

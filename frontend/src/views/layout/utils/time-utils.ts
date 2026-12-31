// Shared timezone catalog for the sidebar clock and header switcher.
export interface TimeZoneOption {
  value: string
  label: string
  short: string
}

export const TIME_ZONES: TimeZoneOption[] = [
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)', short: 'UTC\u00A0\u00A0' },
  { value: 'Asia/Shanghai', label: 'Beijing Time (UTC+8)', short: 'UTC+8' },
  { value: 'Asia/Macau', label: 'Macao Time (UTC+8)', short: 'UTC+8' },
  { value: 'Asia/Tokyo', label: 'Tokyo Time (UTC+9)', short: 'UTC+9' },
]

export function formatZonedDateTime(date: Date, timeZone: string): string {
  const format = (zone: string) => {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(date)
    const pick = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
    return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`
  }
  try {
    return format(timeZone)
  } catch {
    return format('UTC')
  }
}

export function timeZoneShortLabel(value: string): string {
  return TIME_ZONES.find((z) => z.value === value)?.short ?? 'UTC'
}

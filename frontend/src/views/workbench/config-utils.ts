export interface WorkbenchConfig {
  mode: 'light' | 'dark'
  density: 'compact' | 'normal' | 'loose'
  background: string
  columns: number
  widgetSizes: Record<string, { span: number; minHeight: number }>
}

export const DENSITY_GAP: Record<WorkbenchConfig['density'], number> = {
  compact: 8,
  normal: 16,
  loose: 24,
}

/** Parse the stored config; corrupted or incomplete data falls back to defaults */
export function parseSavedConfig(raw: string | null, defaults: WorkbenchConfig): WorkbenchConfig {
  if (!raw) return { ...defaults, widgetSizes: {} }
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...defaults, widgetSizes: {} }
    }
    return {
      ...defaults,
      ...parsed,
      widgetSizes:
        parsed.widgetSizes && typeof parsed.widgetSizes === 'object' && !Array.isArray(parsed.widgetSizes)
          ? parsed.widgetSizes
          : {},
    }
  } catch {
    return { ...defaults, widgetSizes: {} }
  }
}

/** Move movingKey to the targetKey position and return the new order */
export function reorderKeys(keys: string[], movingKey: string, targetKey: string): string[] {
  if (!movingKey || movingKey === targetKey) return keys
  const from = keys.indexOf(movingKey)
  const to = keys.indexOf(targetKey)
  if (from < 0 || to < 0) return keys
  const next = [...keys]
  next.splice(from, 1)
  next.splice(to, 0, movingKey)
  return next
}

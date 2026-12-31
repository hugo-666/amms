// Pure helpers shared by the basic and tree table plugins (CSV import/export, sort, filter).

export type Row = Record<string, any>

/** Strip UTF-8 BOM and parse RFC-4180 style CSV into row objects keyed by the header row. */
export function parseCsv<CsvText extends string>(text: CsvText): Row[] {
  const source = text.replace(/^\uFEFF/, '')
  if (!source.trim()) return []

  const records: string[][] = []
  let field = ''
  let record: string[] = []
  let quoted = false

  for (let i = 0; i < source.length; i++) {
    const char = source[i]
    if (quoted) {
      if (char === '"') {
        if (source[i + 1] === '"') {
          field += '"'
          i++
        } else {
          quoted = false
        }
      } else {
        field += char
      }
    } else if (char === '"') {
      quoted = true
    } else if (char === ',') {
      record.push(field)
      field = ''
    } else if (char === '\r') {
      if (source[i + 1] === '\n') i++
      record.push(field)
      records.push(record)
      record = []
      field = ''
    } else if (char === '\n') {
      record.push(field)
      records.push(record)
      record = []
      field = ''
    } else {
      field += char
    }
  }
  record.push(field)
  records.push(record)

  const nonEmpty = records.filter((row) => row.some((cell) => cell.trim() !== ''))
  if (nonEmpty.length < 2) return []
  const headers = nonEmpty[0].map((header) => header.trim())
  return nonEmpty.slice(1).map((cells) => {
    const row: Row = {}
    headers.forEach((header, index) => {
      if (header) row[header] = cells[index] ?? ''
    })
    return row
  })
}

const escapeCsvCell = (value: unknown): string => {
  const text = value === null || value === undefined ? '' : String(value)
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** Serialize rows to CSV text; prefix with \uFEFF when downloading for Excel. */
export function toCsv<T extends Row>(rows: T[], columns?: Array<{ prop: string; label: string }>): string {
  const props = columns?.length
    ? columns.map((column) => ({ prop: column.prop, label: column.label }))
    : Object.keys(rows[0] ?? {}).map((prop) => ({ prop, label: prop }))
  const lines = [props.map((column) => escapeCsvCell(column.label)).join(',')]
  for (const row of rows) {
    lines.push(props.map((column) => escapeCsvCell(row[column.prop])).join(','))
  }
  return lines.join('\r\n')
}

export function uniqueColumnValues(rows: Row[], prop: string): string[] {
  const values = new Set<string>()
  for (const row of rows) {
    const value = row[prop]
    if (value !== null && value !== undefined && value !== '') values.add(String(value))
  }
  return [...values].sort((a, b) => a.localeCompare(b))
}

/** Filter rows where every active column filter accepts the cell value (OR within a column). */
export function filterRows(rows: Row[], filters: Record<string, string[]>): Row[] {
  const active = Object.entries(filters).filter(([, values]) => values.length > 0)
  if (!active.length) return rows
  return rows.filter((row) =>
    active.every(([prop, values]) => values.includes(String(row[prop] ?? ''))),
  )
}

export function sortRows(
  rows: Row[],
  prop: string,
  order: 'ascending' | 'descending' | null,
): Row[] {
  if (!prop || !order) return [...rows]
  const direction = order === 'ascending' ? 1 : -1
  return [...rows].sort((a, b) => {
    const left = a[prop]
    const right = b[prop]
    if (typeof left === 'number' && typeof right === 'number') return (left - right) * direction
    return String(left ?? '').localeCompare(String(right ?? '')) * direction
  })
}

/** Parse an imported file as JSON array or CSV; returns normalized row objects. */
export function parseImportFile(name: string, content: string): Row[] {
  if (name.toLowerCase().endsWith('.json')) {
    const parsed: unknown = JSON.parse(content)
    if (!Array.isArray(parsed)) throw new Error('JSON must be an array of objects')
    return parsed.filter(
      (item): item is Row => !!item && typeof item === 'object' && !Array.isArray(item),
    )
  }
  return parseCsv(content)
}
